import { bases, board, crystal, distance, passable, type Hex } from './board.js'
import type {
  DamageType, Failure, Fighter, MatchState, Order, Plan, Player, Side, Target, Unit, Validation,
} from './types.js'

interface Stats {
  cost: number
  hp: number
  power: number
  damageType: DamageType
  range: readonly number[]
  armor: number
  resistance: number
}

export const fighters: Readonly<Record<Fighter, Stats>> = {
  spearman:  { cost: 1, hp: 60,  power: 30, damageType: 'physical', range: [1],    armor: 10, resistance: 0 },
  archer:    { cost: 2, hp: 50,  power: 30, damageType: 'physical', range: [2],    armor: 0,  resistance: 10 },
  mage:      { cost: 3, hp: 50,  power: 35, damageType: 'magic',    range: [1, 2], armor: 0,  resistance: 20 },
  priestess: { cost: 2, hp: 55,  power: 15, damageType: 'magic',    range: [1],    armor: 10, resistance: 30 },
  knight:    { cost: 5, hp: 120, power: 50, damageType: 'physical', range: [1],    armor: 30, resistance: 20 },
}

export const roster = Object.keys(fighters) as Fighter[]
export const sides: readonly Side[] = ['left', 'right']
export const enemy = (side: Side): Side => side === 'left' ? 'right' : 'left'

function createPlayer(): Player {
  const units = Object.fromEntries(roster.map(id =>
    [id, { position: 'reserve', hp: fighters[id].hp }],
  )) as Player['units']
  return {
    baseHp: 120, mana: 4, units, scroll: true, teleportUsed: false,
    hand: ['heal'], deck: ['dash'], discard: [],
  }
}

export function createMatch(): MatchState {
  return { round: 1, players: { left: createPlayer(), right: createPlayer() }, outcome: null }
}

export function deployed(at: Unit['position']): at is Hex {
  return at !== 'reserve' && at !== 'dead'
}

export function fighterAt(player: Player, at: Hex): Fighter | undefined {
  return roster.find(id => player.units[id].position === at)
}

export function occupied(state: MatchState, at: Hex): boolean {
  return sides.some(side => fighterAt(state.players[side], at) !== undefined)
}

export function targetPosition(state: MatchState, side: Side, target: Target): Unit['position'] {
  const defender = enemy(side)
  return target === 'base' ? bases[defender] : state.players[defender].units[target].position
}

export function movement(order: Order): readonly Hex[] {
  switch (order.type) {
    case 'move': return order.path
    case 'summon': case 'revive': case 'dash': case 'teleport': return [order.to]
    default: return []
  }
}

export function cost(order: Order): number {
  switch (order.type) {
    case 'summon': return fighters[order.unit].cost
    case 'revive': return 0
    case 'discharge': case 'teleport': case 'restore': return 2
    default: return 1
  }
}

export function spend(player: Player, order: Order): void {
  player.mana -= cost(order)
  if (order.type === 'heal' || order.type === 'dash') {
    player.hand.splice(player.hand.indexOf(order.type), 1)
    player.discard.push(order.type)
  }
}

export function place(player: Player, order: Order, to: Hex): void {
  const unit = player.units[order.unit]
  unit.position = to
  if (order.type === 'teleport') player.teleportUsed = true
  if (order.type === 'revive') {
    player.scroll = false
    unit.hp = fighters[order.unit].hp
  }
}

// Check the full path in the private preview. During execution only the first
// step can prevent the order from starting. Recheck step two after both moves.
export function unavailable(state: MatchState, side: Side, order: Order, preview: boolean): Failure | undefined {
  const player = state.players[side]
  const at = player.units[order.unit].position
  if (player.mana < cost(order)) return 'insufficientMana'
  if ((order.type === 'heal' || order.type === 'dash') && !player.hand.includes(order.type)) return 'noCard'
  if (order.type === 'summon') {
    if (at !== 'reserve') return 'notInReserve'
  } else if (order.type === 'revive') {
    if (!player.scroll) return 'noScroll'
    if (at !== 'dead') return 'notDead'
  } else if (!deployed(at)) return 'unavailable'

  if (order.type === 'move' && (order.path.length < 1 || order.path.length > 2)) return 'invalidPath'
  const path = movement(order)
  for (const [i, to] of path.entries()) {
    if (!preview && i > 0) break
    if (!passable(to)) return 'impassable'
    if (to !== at && occupied(state, to)) return 'occupied'
    if (order.type === 'teleport') {
      if (at === to) return 'occupied'
      if (player.teleportUsed) return 'teleportUsed'
      const byAlly = roster.some(id => {
        const ally = player.units[id].position
        return id !== 'knight' && deployed(ally) && distance(ally, to) === 1
      })
      if (!byAlly) return 'noAlly'
    } else {
      const from = path[i - 1] ?? (deployed(at) ? at : bases[side])
      if (distance(from, to) !== 1) return 'notAdjacent'
    }
  }

  if (!deployed(at)) return
  switch (order.type) {
    case 'mine':
      if (at !== crystal) return 'notOnCrystal'
      break
    case 'restore': {
      if (order.target === 'priestess') return 'selfHeal'
      const ally = player.units[order.target].position
      if (!deployed(ally)) return 'noTarget'
      if (distance(at, ally) > 2) return 'outOfRange'
      break
    }
    case 'attack': case 'teleport': case 'discharge': {
      const from = order.type === 'teleport' ? order.to : at
      const to = order.type === 'discharge' ? order.to : targetPosition(state, side, order.target)
      if (!deployed(to) || !Object.hasOwn(board, to)) return 'noTarget'
      if (!fighters[order.unit].range.includes(distance(from, to))) return 'outOfRange'
      break
    }
  }
}

export function validatePlan(state: MatchState, side: Side, plan: Plan): Validation {
  if (state.outcome) return { ok: false, index: 0, reason: 'matchEnded' }
  // Only project our own positioning and resources. A hidden response can
  // change hits, so never assume that a planned attack clears an enemy cell.
  const preview = structuredClone(state)
  const player = preview.players[side]
  const actions = new Map<Fighter, number>()
  const attacks = new Set<Fighter>()
  let revived: Fighter | undefined
  let mined = false
  for (const [index, order] of plan.entries()) {
    const { type, unit } = order
    if (type !== 'summon' && type !== 'revive' && type !== 'dash' && type !== 'heal') {
      if (revived === unit) return { ok: false, index, reason: 'justRevived' }
      const count = actions.get(unit) ?? 0
      if (count >= 2) return { ok: false, index, reason: 'orderLimit' }
      actions.set(unit, count + 1)
      if (type === 'mine') {
        if (mined) return { ok: false, index, reason: 'alreadyMined' }
        mined = true
      } else if (type !== 'move') {
        if (attacks.has(unit)) return { ok: false, index, reason: 'attackLimit' }
        attacks.add(unit)
      }
    }
    const reason = unavailable(preview, side, order, true)
    if (reason) return { ok: false, index, reason }
    spend(player, order)
    for (const to of movement(order)) place(player, order, to)
    if (type === 'revive') revived = unit
  }
  return { ok: true, cost: state.players[side].mana - player.mana }
}
