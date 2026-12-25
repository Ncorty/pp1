import { describe, expect, it } from 'vitest'
import {
  bases, board, createMatch, crystal, distance, passable, resolveRound, surrender, validatePlan,
  type Hex, type Plan,
} from '../../src/core/index.js'

describe('Три переправы', () => {
  it('воспроизводит размеры поля, препятствия и проходимые переправы', () => {
    const cells = Object.keys(board) as Hex[]
    const ofKind = (kind: string) => cells.filter(cell => board[cell] === kind)
    expect(cells).toHaveLength(77)
    expect(cells.filter(passable)).toHaveLength(59)
    expect(ofKind('base')).toEqual([bases.left, bases.right])
    expect(ofKind('crystal')).toEqual([crystal])
    expect(ofKind('bridge')).toEqual(['E2', 'E8'])
    expect(ofKind('water')).toEqual(['E1', 'E3', 'E4', 'E6', 'E7', 'E9'])
    expect(ofKind('forest')).toEqual(['B1', 'C6', 'D1', 'F8', 'G4', 'H8'])
    expect(ofKind('wall')).toEqual(['C4', 'D6', 'F3', 'G6'])
  })

  it('допускает каждый шаг трёх маршрутов SVG между базами', () => {
    const routes: Hex[][] = [
      ['A5', 'B4', 'B3', 'C3', 'D2', 'E2', 'F2', 'G3', 'H3', 'H4', 'I5'],
      ['A5', 'B5', 'C5', 'D4', 'E5', 'F5', 'G5', 'H4', 'I5'],
      ['A5', 'B5', 'B6', 'C7', 'D7', 'E8', 'F7', 'G7', 'H6', 'H5', 'I5'],
    ]
    for (const route of routes) {
      expect(route.slice(1, -1).every(passable)).toBe(true)
      for (const [i, to] of route.slice(1).entries()) expect(distance(route[i]!, to)).toBe(1)
      const crossing = route[Math.floor(route.length / 2)]!
      expect(distance(bases.left, crossing)).toBe((route.length - 1) / 2)
      expect(distance(bases.right, crossing)).toBe((route.length - 1) / 2)
    }
  })
})

describe('Планирование', () => {
  it('проверяет обе клетки пути и занятость соседей базы', () => {
    const state = createMatch()
    state.players.left.units.archer.position = 'B4'
    const check = (plan: Plan) => validatePlan(state, 'left', plan)
    expect(check([{ type: 'move', unit: 'archer', path: ['C5', 'C4'] }])).toMatchObject({ reason: 'impassable' })
    expect(check([{ type: 'move', unit: 'archer', path: ['B5', 'B6', 'B7'] }])).toMatchObject({ reason: 'invalidPath' })
    expect(check([{ type: 'move', unit: 'archer', path: ['D4'] }])).toMatchObject({ reason: 'notAdjacent' })
    expect(check([{ type: 'summon', unit: 'mage', to: 'B4' }])).toMatchObject({ reason: 'occupied' })
    expect(check([{ type: 'summon', unit: 'archer', to: 'B5' }])).toMatchObject({ reason: 'notInReserve' })
    expect(check([{ type: 'revive', unit: 'knight', to: 'B5' }])).toMatchObject({ reason: 'notDead' })
  })

  it('учитывает перемещение, добычу и умение в лимитах бойца', () => {
    const state = createMatch()
    state.players.left.units.mage.position = 'D4'
    state.players.right.units.archer.position = 'F5'
    const mine: Plan = [{ type: 'move', unit: 'mage', path: ['E5'] }, { type: 'mine', unit: 'mage' }]
    expect(validatePlan(state, 'left', [...mine, { type: 'attack', unit: 'mage', target: 'archer' }]))
      .toEqual({ ok: false, index: 2, reason: 'orderLimit' })
    expect(validatePlan(state, 'left', [
      { type: 'discharge', unit: 'mage', to: 'E5' }, { type: 'attack', unit: 'mage', target: 'archer' },
    ])).toMatchObject({ reason: 'attackLimit' })
    state.players.left.units.mage.position = crystal
    expect(validatePlan(state, 'left', [
      { type: 'mine', unit: 'mage' }, { type: 'mine', unit: 'mage' },
    ])).toMatchObject({ reason: 'alreadyMined' })
  })

  it('сохраняет карты, разрешает обе сверх двух действий и отправляет их в сброс', () => {
    const { state } = resolveRound(createMatch(), { left: [], right: [] })
    expect(state.players.left.hand).toEqual(['heal', 'dash'])
    state.players.left.units.archer = { position: 'B5', hp: 40 }
    const left: Plan = [
      { type: 'move', unit: 'archer', path: ['C5'] },
      { type: 'move', unit: 'archer', path: ['D4'] },
      { type: 'dash', unit: 'archer', to: 'E5' },
      { type: 'heal', unit: 'archer' },
    ]
    const third = resolveRound(state, { left, right: [] }).state
    expect(third.players.left.units.archer).toEqual({ position: 'E5', hp: 50 })
    expect(third.players.left.hand).toEqual([])
    expect(third.players.left.discard).toEqual(['dash', 'heal'])
    expect(validatePlan(third, 'left', [{ type: 'heal', unit: 'archer' }])).toMatchObject({ reason: 'noCard' })
  })
})

describe('Изменения после раскрытия', () => {
  it('не пускает на клетку, занятую в начале второго шага, даже если боец ушёл', () => {
    const state = createMatch()
    state.players.left.units.spearman.position = 'B4'
    state.players.right.units.mage.position = 'D4'
    const result = resolveRound(state, {
      left: [{ type: 'move', unit: 'spearman', path: ['B5', 'C5'] }],
      right: [{ type: 'move', unit: 'mage', path: ['C5', 'D5'] }],
    })
    expect(result.state.players.left.units.spearman.position).toBe('B5')
    expect(result.state.players.right.units.mage.position).toBe('D5')
    expect(result.events).toContainEqual(expect.objectContaining({ type: 'blocked', step: 2, reason: 'occupied' }))
  })

  it('после столкновения на втором шаге пропускает добычу без оплаты', () => {
    const state = createMatch()
    state.players.left.units.spearman.position = 'C5'
    state.players.right.units.spearman.position = 'G5'
    const result = resolveRound(state, {
      left: [{ type: 'move', unit: 'spearman', path: ['D4', 'E5'] }, { type: 'mine', unit: 'spearman' }],
      right: [{ type: 'move', unit: 'spearman', path: ['F5', 'E5'] }],
    })
    expect(result.state.players.left.units.spearman.position).toBe('D4')
    expect(result.state.players.right.units.spearman.position).toBe('F5')
    expect(result.state.players.left.mana).toBe(6)
    expect(result.events).toContainEqual(expect.objectContaining({ type: 'skipped', pair: 2, reason: 'notOnCrystal' }))
  })

  it('при гибели бойца пропускает лечение, сохраняя ману и карту', () => {
    const state = createMatch()
    state.players.left.units.spearman = { position: 'E5', hp: 10 }
    state.players.right.units.knight.position = 'F5'
    const result = resolveRound(state, {
      left: [{ type: 'mine', unit: 'spearman' }, { type: 'heal', unit: 'spearman' }],
      right: [{ type: 'attack', unit: 'knight', target: 'spearman' }],
    })
    expect(result.state.players.left.hand).toEqual(['heal', 'dash'])
    expect(result.events).toContainEqual(expect.objectContaining({ type: 'skipped', reason: 'unavailable' }))
    expect(result.events).toContainEqual(expect.objectContaining({ type: 'roundStarted', before: 3, bonus: 2 }))
  })

  it('сохраняет свиток при споре за клетку воскрешения', () => {
    const state = createMatch()
    state.players.left.units.mage = { position: 'dead', hp: 0 }
    state.players.right.units.knight.position = 'C5'
    const result = resolveRound(state, {
      left: [{ type: 'revive', unit: 'mage', to: 'B5' }],
      right: [{ type: 'move', unit: 'knight', path: ['B5'] }],
    })
    expect(result.state.players.left.scroll).toBe(true)
    expect(result.state.players.left.units.mage.position).toBe('dead')
  })

  it('различает сорванный перенос и уход цели после успешного переноса', () => {
    const state = createMatch()
    state.players.left.units.knight.position = 'B5'
    state.players.left.units.archer.position = 'C5'
    state.players.right.units.mage.position = 'E5'
    const left: Plan = [{ type: 'teleport', unit: 'knight', to: 'D4', target: 'mage' }]
    const clash = resolveRound(state, { left, right: [{ type: 'move', unit: 'mage', path: ['D4'] }] })
    expect(clash.state.players.left.teleportUsed).toBe(false)
    expect(clash.state.players.left.units.knight.position).toBe('B5')
    expect(clash.state.players.right.units.mage.hp).toBe(50)
    const miss = resolveRound(state, { left, right: [{ type: 'move', unit: 'mage', path: ['F5'] }] })
    expect(miss.state.players.left.teleportUsed).toBe(true)
    expect(miss.state.players.left.units.knight.position).toBe('D4')
    expect(miss.events).toContainEqual(expect.objectContaining({ type: 'missed', reason: 'outOfRange' }))
  })

  it('жрица лечит до удара, тратит атаку и не может лечить себя', () => {
    const state = createMatch()
    state.players.left.units.priestess.position = 'C5'
    state.players.left.units.spearman = { position: 'D4', hp: 10 }
    state.players.right.units.spearman.position = 'E5'
    const left: Plan = [{ type: 'restore', unit: 'priestess', target: 'spearman' }]
    const result = resolveRound(state, { left, right: [{ type: 'attack', unit: 'spearman', target: 'spearman' }] })
    expect(result.state.players.left.units.spearman.hp).toBe(8)
    expect(validatePlan(state, 'left', [...left, ...left])).toMatchObject({ reason: 'attackLimit' })
    expect(validatePlan(state, 'left', [{ type: 'restore', unit: 'priestess', target: 'priestess' }]))
      .toMatchObject({ reason: 'selfHeal' })
  })

  it('округляет половины вверх, выбирая только соответствующую защиту', () => {
    const state = createMatch()
    state.players.left.units.archer.position = 'C5'
    state.players.left.units.priestess.position = 'D4'
    state.players.right.units.knight.position = 'E5'
    state.players.right.units.mage.position = 'F5'
    const result = resolveRound(state, {
      left: [{ type: 'attack', unit: 'archer', target: 'knight' }],
      right: [{ type: 'attack', unit: 'mage', target: 'priestess' }],
    })
    expect(result.state.players.right.units.knight.hp).toBe(99)
    expect(result.state.players.left.units.priestess.hp).toBe(30)
  })

  it('срезает избыток маны и не переносит бонус ещё на один раунд', () => {
    const state = createMatch()
    state.players.left.mana = 5
    state.players.left.units.spearman.position = 'E5'
    const mined = resolveRound(state, { left: [{ type: 'mine', unit: 'spearman' }], right: [] })
    const idle = resolveRound(state, { left: [], right: [] })
    expect(mined.state).toEqual(idle.state)
    const next = resolveRound(mined.state, { left: [{ type: 'summon', unit: 'knight', to: 'B5' }], right: [] })
    expect(next.state.players.left.mana).toBe(6)
  })
})

describe('Конец партии', () => {
  it('победа за разрушенную базу и сдача исключают следующий раунд', () => {
    const state = createMatch()
    state.players.left.units.mage.position = 'G5'
    state.players.right.baseHp = 35
    const win = resolveRound(state, { left: [{ type: 'attack', unit: 'mage', target: 'base' }], right: [] })
    expect(win.state.outcome).toEqual({ winner: 'left', reason: 'base' })
    const loss = surrender(state, 'left')
    expect(loss.state.outcome).toEqual({ winner: 'right', reason: 'surrender' })
    expect(state.outcome).toBeNull()
    expect(() => resolveRound(loss.state, { left: [], right: [] })).toThrow('matchEnded')
    expect(() => surrender(win.state, 'left')).toThrow('matchEnded')
  })

  it('объявляет ничью после потери всех пятерых с обеих сторон без свитков', () => {
    const state = createMatch()
    for (const player of Object.values(state.players)) {
      player.scroll = false
      for (const unit of Object.values(player.units)) {
        unit.hp = 0
        unit.position = 'dead'
      }
    }
    state.players.left.units.spearman = { position: 'D4', hp: 1 }
    state.players.right.units.spearman = { position: 'E5', hp: 1 }
    const hit: Plan = [{ type: 'attack', unit: 'spearman', target: 'spearman' }]
    const result = resolveRound(state, { left: hit, right: hit })
    expect(result.state.outcome).toEqual({ winner: 'draw', reason: 'exhaustion' })
  })
})
