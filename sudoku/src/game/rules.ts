const GROUPS: number[][] = [];

for (let row = 0; row < 9; row += 1) {
  const cells: number[] = [];
  for (let col = 0; col < 9; col += 1) cells.push(row * 9 + col);
  GROUPS.push(cells);
}

for (let col = 0; col < 9; col += 1) {
  const cells: number[] = [];
  for (let row = 0; row < 9; row += 1) cells.push(row * 9 + col);
  GROUPS.push(cells);
}

for (let boxRow = 0; boxRow < 3; boxRow += 1) {
  for (let boxCol = 0; boxCol < 3; boxCol += 1) {
    const cells: number[] = [];
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        cells.push((boxRow * 3 + row) * 9 + (boxCol * 3 + col));
      }
    }
    GROUPS.push(cells);
  }
}

export function boxOf(index: number): number {
  return Math.floor(index / 27) * 3 + Math.floor((index % 9) / 3);
}

export function sharesUnit(a: number, b: number): boolean {
  return Math.floor(a / 9) === Math.floor(b / 9) || a % 9 === b % 9 || boxOf(a) === boxOf(b);
}

export function clashIndexes(values: readonly number[]): Set<number> {
  const clashes = new Set<number>();
  for (const group of GROUPS) {
    const seen = new Map<number, number[]>();
    for (const index of group) {
      const digit = values[index];
      if (!digit) continue;
      const list = seen.get(digit);
      if (list) list.push(index);
      else seen.set(digit, [index]);
    }
    for (const list of seen.values()) {
      if (list.length < 2) continue;
      for (const index of list) clashes.add(index);
    }
  }
  return clashes;
}

export function isCompleteAndValid(values: readonly number[]): boolean {
  if (values.length !== 81) return false;
  for (const value of values) {
    if (value < 1 || value > 9) return false;
  }
  return clashIndexes(values).size === 0;
}
