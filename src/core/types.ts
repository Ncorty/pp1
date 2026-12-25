import type { Hex } from './board.js'

export type Side = 'left' | 'right'
export type Fighter = 'spearman' | 'archer' | 'mage' | 'priestess' | 'knight'
export type Target = Fighter | 'base'
export type Tactic = 'heal' | 'dash'
export type DamageType = 'physical' | 'magic'

export type Unit = { hp: number, position: Hex | 'reserve' | 'dead' }

export interface Player {
  baseHp: number
  mana: number
  units: Record<Fighter, Unit>
  hand: Tactic[]
  deck: Tactic[]
  discard: Tactic[]
  scroll: boolean
  teleportUsed: boolean
}

export type Outcome =
  | { winner: Side, reason: 'base' | 'surrender' }
  | { winner: 'draw', reason: 'bothBases' | 'exhaustion' }

export interface MatchState {
  round: number
  players: Record<Side, Player>
  outcome: Outcome | null
}

export type Order =
  | { type: 'summon', unit: Fighter, to: Hex }
  | { type: 'revive', unit: Fighter, to: Hex }
  | { type: 'dash', unit: Fighter, to: Hex }
  | { type: 'move', unit: Fighter, path: readonly Hex[] }
  | { type: 'attack', unit: Fighter, target: Target }
  | { type: 'mine', unit: Fighter }
  | { type: 'heal', unit: Fighter }
  | { type: 'discharge', unit: 'mage', to: Hex }
  | { type: 'restore', unit: 'priestess', target: Fighter }
  | { type: 'teleport', unit: 'knight', to: Hex, target: Target }

export type Plan = readonly Order[]
export type Plans = Readonly<Record<Side, Plan>>

export type Failure =
  | 'matchEnded' | 'insufficientMana' | 'orderLimit' | 'attackLimit' | 'justRevived'
  | 'unavailable' | 'notInReserve' | 'notDead' | 'noScroll' | 'noCard'
  | 'invalidPath' | 'impassable' | 'occupied' | 'notAdjacent' | 'noAlly'
  | 'noTarget' | 'outOfRange' | 'selfHeal' | 'teleportUsed' | 'notOnCrystal' | 'alreadyMined'

export type Validation =
  | { ok: true, cost: number }
  | { ok: false, index: number, reason: Failure }

type ActionEvent = { pair: number, side: Side } & (
  | { type: 'started', order: Order, cost: number, mana: number }
  | { type: 'skipped', order: Order, reason: Failure }
  | { type: 'moved', unit: Fighter, from: Unit['position'], to: Hex, step: number }
  | { type: 'blocked', unit: Fighter, to: Hex, step: number, reason: 'collision' | 'occupied' }
  | { type: 'healed', target: Fighter, amount: number, hp: number }
  | { type: 'mined', unit: Fighter, bonus: number }
  | { type: 'missed', unit: Fighter, reason: 'empty' | 'outOfRange' }
  | { type: 'hit', unit: Fighter, target: Target, damageType: DamageType, damage: number, hp: number }
  | { type: 'died', unit: Fighter, at: Hex }
)

export type BattleEvent = ActionEvent
  | { type: 'roundStarted', round: number, side: Side, before: number, bonus: number, mana: number, drawn: Tactic | null }
  | { type: 'ended', outcome: Outcome }

export interface RoundResult {
  state: MatchState
  events: BattleEvent[]
}
