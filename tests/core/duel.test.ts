import { describe, expect, it } from 'vitest'
import {
  createMatch, resolveRound, validatePlan, type MatchState, type Plan, type Plans,
} from '../../src/core/index.js'

const leftRush: Plan = [
  { type: 'summon', unit: 'spearman', to: 'B5' },
  { type: 'move', unit: 'spearman', path: ['C5', 'D4'] },
  { type: 'move', unit: 'spearman', path: ['E5'] },
]
const rightRush: Plan = [
  { type: 'summon', unit: 'spearman', to: 'H4' },
  { type: 'move', unit: 'spearman', path: ['G5', 'F5'] },
  { type: 'move', unit: 'spearman', path: ['E5'] },
]

function replay(input: MatchState, plans: Plans) {
  const original = structuredClone({ input, plans })
  const result = resolveRound(input, plans)
  expect(result).toStrictEqual(resolveRound(input, plans))
  expect(result).toStrictEqual(resolveRound(input, { right: plans.right, left: plans.left }))
  expect({ input, plans }).toStrictEqual(original)
  return result
}

describe('Сценарии из docs/duel-checks.md', () => {
  it('1. Отклоняет рыцаря за пять маны при запасе четыре', () => {
    const state = createMatch()
    const left: Plan = [{ type: 'summon', unit: 'knight', to: 'B5' }]
    expect(validatePlan(state, 'left', left)).toEqual({ ok: false, index: 0, reason: 'insufficientMana' })
    expect(() => resolveRound(state, { left, right: [] })).toThrow('insufficientMana')
    expect(state).toStrictEqual(createMatch())
  })

  it('2. Копейщик доходит до центра за три маны и добывает бонус на третий раунд', () => {
    const first = replay(createMatch(), { left: leftRush, right: [] })
    expect(first.state.players.left.units.spearman.position).toBe('E5')
    expect(first.state.players.left.mana).toBe(4)
    expect(first.events).toContainEqual({
      type: 'roundStarted', round: 2, side: 'left', before: 1, bonus: 0, mana: 4, drawn: 'dash',
    })
    const second = replay(first.state, { left: [{ type: 'mine', unit: 'spearman' }], right: [] })
    expect(second.state.round).toBe(3)
    expect(second.state.players.left.mana).toBe(8)
    expect(second.events).toContainEqual({
      type: 'roundStarted', round: 3, side: 'left', before: 3, bonus: 2, mana: 8, drawn: null,
    })
  })

  it('3. Оба копейщика оплачивают последний шаг и остаются на берегах', () => {
    const { state, events } = replay(createMatch(), { left: leftRush, right: rightRush })
    expect(state.players.left.units.spearman.position).toBe('D4')
    expect(state.players.right.units.spearman.position).toBe('F5')
    expect(events.filter(e => e.type === 'blocked')).toEqual([
      { type: 'blocked', pair: 3, step: 1, side: 'left', unit: 'spearman', to: 'E5', reason: 'collision' },
      { type: 'blocked', pair: 3, step: 1, side: 'right', unit: 'spearman', to: 'E5', reason: 'collision' },
    ])
    expect(state.players.left.mana).toBe(4)
    expect(state.players.right.mana).toBe(4)
  })

  it('4. Лучница тратит ману и промахивается по подошедшему вплотную врагу', () => {
    const input = createMatch()
    input.players.left.units.archer.position = 'C5'
    input.players.right.units.spearman.position = 'E5'
    const { state, events } = replay(input, {
      left: [{ type: 'attack', unit: 'archer', target: 'spearman' }],
      right: [{ type: 'move', unit: 'spearman', path: ['D4'] }],
    })
    expect(state.players.right.units.spearman).toEqual({ position: 'D4', hp: 60 })
    expect(state.players.left.mana).toBe(6)
    expect(events.map(e => e.type)).toEqual(['started', 'started', 'moved', 'missed', 'roundStarted', 'roundStarted'])
  })

  it('5. Разряд на пустой гекс наносит вошедшему рыцарю 28 урона', () => {
    const input = createMatch()
    input.players.left.units.mage.position = 'C5'
    input.players.right.units.knight.position = 'F5'
    const { state, events } = replay(input, {
      left: [{ type: 'discharge', unit: 'mage', to: 'E5' }],
      right: [{ type: 'move', unit: 'knight', path: ['E5'] }],
    })
    expect(state.players.right.units.knight).toEqual({ position: 'E5', hp: 92 })
    expect(events).toContainEqual(expect.objectContaining({ type: 'hit', damage: 28, damageType: 'magic' }))
    expect(state.players.left.mana).toBe(5)
  })

  it('6. Два смертельных удара проходят одновременно, оба свитка остаются', () => {
    const input = createMatch()
    input.players.left.units.spearman = { position: 'D4', hp: 27 }
    input.players.right.units.spearman = { position: 'E5', hp: 27 }
    const hit: Plan = [{ type: 'attack', unit: 'spearman', target: 'spearman' }]
    const { state, events } = replay(input, { left: hit, right: hit })
    expect(events.filter(e => e.type === 'hit').map(e => e.damage)).toEqual([27, 27])
    expect(events.filter(e => e.type === 'died')).toHaveLength(2)
    for (const player of Object.values(state.players)) {
      expect(player.units.spearman).toEqual({ position: 'dead', hp: 0 })
      expect(player.scroll).toBe(true)
    }
    expect(state.outcome).toBeNull()
  })

  it('7. Успешный перенос остаётся потраченным после гибели и воскрешения', () => {
    const input = createMatch()
    input.players.left.units.knight = { position: 'B5', hp: 21 }
    input.players.left.units.archer.position = 'C5'
    input.players.right.units.spearman.position = 'E5'
    const teleport: Plan = [{ type: 'teleport', unit: 'knight', to: 'D4', target: 'spearman' }]
    const first = replay(input, { left: teleport, right: [] })
    expect(first.state.players.right.units.spearman.hp).toBe(15)
    const second = replay(first.state, {
      left: [], right: [{ type: 'attack', unit: 'spearman', target: 'knight' }],
    })
    expect(second.state.players.left.units.knight.position).toBe('dead')
    const revive: Plan = [{ type: 'revive', unit: 'knight', to: 'B5' }]
    const walk: Plan = [{ type: 'move', unit: 'knight', path: ['B4'] }]
    expect(validatePlan(second.state, 'left', [...revive, ...walk]))
      .toEqual({ ok: false, index: 1, reason: 'justRevived' })
    const third = replay(second.state, { left: revive, right: [] })
    expect(third.state.players.left.units.knight).toEqual({ position: 'B5', hp: 120 })
    expect(third.state.players.left.scroll).toBe(false)
    expect(validatePlan(third.state, 'left', walk)).toEqual({ ok: true, cost: 1 })
    expect(validatePlan(third.state, 'left', teleport)).toMatchObject({ reason: 'teleportUsed' })
  })

  it('8. Одновременное разрушение баз немедленно завершает партию вничью', () => {
    const input = createMatch()
    input.players.left.baseHp = input.players.right.baseHp = 30
    input.players.left.units.spearman.position = 'H4'
    input.players.right.units.spearman.position = 'B5'
    const plan: Plan = [
      { type: 'attack', unit: 'spearman', target: 'base' },
      { type: 'heal', unit: 'spearman' },
    ]
    const { state, events } = replay(input, { left: plan, right: plan })
    expect(state.outcome).toEqual({ winner: 'draw', reason: 'bothBases' })
    expect(state.round).toBe(1)
    expect(state.players.left.baseHp).toBe(0)
    expect(state.players.right.baseHp).toBe(0)
    expect(events.map(e => e.type)).toEqual(['started', 'started', 'hit', 'hit', 'ended'])
  })
})
