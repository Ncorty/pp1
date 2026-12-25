// Columns B, D, F and H start half a hex lower and have only eight cells.
type Column = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I'
export type Hex = `${Column}${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}` | `${'A' | 'C' | 'E' | 'G' | 'I'}9`
export type Terrain = 'ground' | 'water' | 'bridge' | 'crystal' | 'forest' | 'wall' | 'base'

export const bases = { left: 'A5', right: 'I5' } as const
export const crystal = 'E5'

const columns = [
  '....B....', 'F.......', '...W.F...', 'F....W..', '~=~~*~~=~',
  '..W....F', '...F.W...', '.......F', '....B....',
]
const terrain: Record<string, Terrain> = {
  '.': 'ground', B: 'base', F: 'forest', W: 'wall', '~': 'water', '=': 'bridge', '*': 'crystal',
}

export const board = Object.freeze(Object.fromEntries(
  columns.flatMap((column, i) => [...column].map((symbol, j) =>
    [String.fromCharCode(65 + i) + (j + 1), terrain[symbol]],
  )),
) as Record<Hex, Terrain>)

export function passable(hex: Hex): boolean {
  return board[hex] === 'ground' || board[hex] === 'bridge' || board[hex] === 'crystal'
}

// Convert the offset rows to axial coordinates before measuring range.
export function distance(a: Hex, b: Hex): number {
  const x = a.charCodeAt(0) - 65
  const y = b.charCodeAt(0) - 65
  const dq = x - y
  const dr = Number(a[1]) - Math.floor(x / 2) - Number(b[1]) + Math.floor(y / 2)
  return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr))
}
