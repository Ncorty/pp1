import { distance, type Hex } from './board.js'
import {
  cost, deployed, enemy, fighterAt, fighters, movement, occupied, place, roster, sides, spend,
  targetPosition, unavailable, validatePlan,
} from './rules.js'
import type {
  BattleEvent, Fighter, MatchState, Order, Outcome, Plans, RoundResult, Side, Target,
} from './types.js'

interface Action {
  side: Side
  order: Order
}

interface Round extends RoundResult {
  pair: number
  bonus: Record<Side, number>
}

function beginOrders(round: Round, plans: Plans): Action[] {
  const { state, pair, events } = round
  const active: Action[] = []
  for (const side of sides) {
    const order = structuredClone(plans[side][pair - 1])
    if (!order) continue
    const reason = unavailable(state, side, order, false)
    if (reason) {
      events.push({ type: 'skipped', side, pair, order, reason })
      continue
    }
    const player = state.players[side]
    spend(player, order)
    events.push({ type: 'started', side, pair, order, cost: cost(order), mana: player.mana })
    active.push({ side, order })
  }
  return active
}

function move(round: Round, active: Action[]): void {
  const { state, pair, events } = round
  for (const step of [1, 2]) {
    // Both checks must see the same occupied cells, even when a unit leaves.
    const intents = active.flatMap(action => {
      const to = movement(action.order)[step - 1]
      return to ? [{ action, to, occupied: occupied(state, to) }] : []
    })
    for (const intent of intents) {
      const { action, to } = intent
      const { side, order } = action
      const unit = order.unit
      const collision = intents.some(other => other !== intent && other.to === to)
      if (intent.occupied || collision) {
        events.push({
          type: 'blocked', side, pair, unit, step, to, reason: intent.occupied ? 'occupied' : 'collision',
        })
        // A stopped path loses its remaining steps, including the knight's strike.
        active.splice(active.indexOf(action), 1)
        continue
      }
      const player = state.players[side]
      const from = player.units[unit].position
      place(player, order, to)
      events.push({ type: 'moved', side, pair, unit, step, from, to })
    }
  }
}

function support(round: Round, active: Action[]): void {
  const { state, pair, events } = round
  for (const { side, order } of active) {
    if (order.type === 'mine') {
      round.bonus[side] = 2
      events.push({ type: 'mined', side, pair, unit: order.unit, bonus: 2 })
    } else if (order.type === 'heal' || order.type === 'restore') {
      const target = order.type === 'heal' ? order.unit : order.target
      const unit = state.players[side].units[target]
      const amount = Math.min(fighters[target].hp - unit.hp, order.type === 'heal' ? 30 : 25)
      unit.hp += amount
      events.push({ type: 'healed', side, pair, target, amount, hp: unit.hp })
    }
  }
}

function attacks(round: Round, active: Action[]): void {
  const { state, pair, events } = round
  const hits: { side: Side, unit: Fighter, target: Target }[] = []
  for (const { side, order } of active) {
    if (order.type !== 'attack' && order.type !== 'discharge' && order.type !== 'teleport') continue
    const unit = order.unit
    const target = order.type === 'discharge'
      ? fighterAt(state.players[enemy(side)], order.to)
      : order.target
    if (!target) {
      events.push({ type: 'missed', side, pair, unit, reason: 'empty' })
      continue
    }
    const from = state.players[side].units[unit].position
    const to = targetPosition(state, side, target)
    if (!deployed(from) || !deployed(to) || !fighters[unit].range.includes(distance(from, to))) {
      events.push({ type: 'missed', side, pair, unit, reason: 'outOfRange' })
      continue
    }
    hits.push({ side, unit, target })
  }

  // Lock in both hits before applying either. Only remove the fallen afterwards.
  for (const { side, unit, target } of hits) {
    const defender = state.players[enemy(side)]
    const { power, damageType } = fighters[unit]
    const defense = target === 'base' ? 0
      : damageType === 'physical' ? fighters[target].armor : fighters[target].resistance
    const damage = Math.round(power * (100 - defense) / 100)
    const before = target === 'base' ? defender.baseHp : defender.units[target].hp
    const hp = Math.max(0, before - damage)
    if (target === 'base') defender.baseHp = hp
    else defender.units[target].hp = hp
    events.push({ type: 'hit', side, pair, unit, target, damageType, damage, hp })
  }
  for (const { side, target } of hits) {
    if (target === 'base') continue
    const owner = enemy(side)
    const fallen = state.players[owner].units[target]
    if (fallen.hp === 0 && deployed(fallen.position)) {
      events.push({ type: 'died', side: owner, pair, unit: target, at: fallen.position })
      fallen.position = 'dead'
    }
  }
}

function outcome({ players }: MatchState): Outcome | null {
  if (!players.left.baseHp && !players.right.baseHp) return { winner: 'draw', reason: 'bothBases' }
  for (const side of sides) {
    if (!players[side].baseHp) return { winner: enemy(side), reason: 'base' }
  }
  if (sides.every(side => !players[side].scroll &&
    roster.every(id => players[side].units[id].position === 'dead'))) {
    return { winner: 'draw', reason: 'exhaustion' }
  }
  return null
}

function nextRound({ state, events, bonus }: Round): void {
  state.round++
  for (const side of sides) {
    const player = state.players[side]
    const before = player.mana
    player.mana = Math.min(8, before + 3 + bonus[side])
    const drawn = state.round === 2 ? player.deck.shift() ?? null : null
    if (drawn) player.hand.push(drawn)
    events.push({
      type: 'roundStarted', round: state.round, side, before, bonus: bonus[side], mana: player.mana, drawn,
    })
  }
}

export function resolveRound(input: MatchState, plans: Plans): RoundResult {
  for (const side of sides) {
    const result = validatePlan(input, side, plans[side])
    if (!result.ok) throw new RangeError(`${side}[${result.index}]: ${result.reason}`)
  }
  const state = structuredClone(input)
  const events: BattleEvent[] = []
  const round: Round = { state, events, pair: 1, bonus: { left: 0, right: 0 } }
  const count = Math.max(plans.left.length, plans.right.length)
  for (; round.pair <= count; round.pair++) {
    const active = beginOrders(round, plans)
    move(round, active)
    support(round, active)
    attacks(round, active)
    state.outcome = outcome(state)
    if (state.outcome) {
      events.push({ type: 'ended', outcome: state.outcome })
      return { state, events }
    }
  }
  nextRound(round)
  return { state, events }
}

export function surrender(input: MatchState, side: Side): RoundResult {
  if (input.outcome) throw new RangeError('matchEnded')
  const state = structuredClone(input)
  state.outcome = { winner: enemy(side), reason: 'surrender' }
  return { state, events: [{ type: 'ended', outcome: state.outcome }] }
}
