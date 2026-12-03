const DIGIT_BITS = 0b1111111110;
const ATTEMPTS = 20;

export type Level = "simple" | "medium" | "difficult";

const CLUES: Record<Level, number> = {
  simple: 42,
  medium: 32,
  difficult: 26,
};

export type Puzzle = {
  level: Level;
  puzzle: number[];
  solution: number[];
};

type Masks = {
  rows: number[];
  cols: number[];
  boxes: number[];
};

function boxOf(index: number): number {
  return Math.floor(index / 27) * 3 + Math.floor((index % 9) / 3);
}

function popcount(value: number): number {
  let count = 0;
  let bits = value;
  while (bits) {
    bits &= bits - 1;
    count += 1;
  }
  return count;
}

function masksFrom(grid: readonly number[]): Masks {
  const rows = Array<number>(9).fill(0);
  const cols = Array<number>(9).fill(0);
  const boxes = Array<number>(9).fill(0);
  for (let index = 0; index < 81; index += 1) {
    const digit = grid[index];
    if (!digit) continue;
    const bit = 1 << digit;
    rows[Math.floor(index / 9)] |= bit;
    cols[index % 9] |= bit;
    boxes[boxOf(index)] |= bit;
  }
  return { rows, cols, boxes };
}

function candidateMask(masks: Masks, index: number): number {
  const row = Math.floor(index / 9);
  const col = index % 9;
  return DIGIT_BITS & ~(masks.rows[row] | masks.cols[col] | masks.boxes[boxOf(index)]);
}

function place(grid: number[], masks: Masks, index: number, digit: number): void {
  const bit = 1 << digit;
  grid[index] = digit;
  masks.rows[Math.floor(index / 9)] |= bit;
  masks.cols[index % 9] |= bit;
  masks.boxes[boxOf(index)] |= bit;
}

function unplace(grid: number[], masks: Masks, index: number, digit: number): void {
  const bit = ~(1 << digit);
  grid[index] = 0;
  masks.rows[Math.floor(index / 9)] &= bit;
  masks.cols[index % 9] &= bit;
  masks.boxes[boxOf(index)] &= bit;
}

function shuffledDigits(mask: number): number[] {
  const digits: number[] = [];
  let bits = mask;
  while (bits) {
    const bit = bits & -bits;
    digits.push(Math.log2(bit));
    bits ^= bit;
  }
  for (let i = digits.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const swap = digits[i];
    digits[i] = digits[j];
    digits[j] = swap;
  }
  return digits;
}

function shuffledIndexes(): number[] {
  const indexes = Array.from({ length: 81 }, (_, index) => index);
  for (let i = indexes.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const swap = indexes[i];
    indexes[i] = indexes[j];
    indexes[j] = swap;
  }
  return indexes;
}

function fillGrid(): number[] {
  const grid = Array<number>(81).fill(0);
  const masks = masksFrom(grid);

  function search(index: number): boolean {
    if (index === 81) return true;
    for (const digit of shuffledDigits(candidateMask(masks, index))) {
      place(grid, masks, index, digit);
      if (search(index + 1)) return true;
      unplace(grid, masks, index, digit);
    }
    return false;
  }

  if (!search(0)) throw new Error("Could not fill a grid.");
  return grid;
}

export function countSolutions(source: readonly number[], limit = 2): number {
  const grid = source.slice();
  const masks = masksFrom(grid);
  let found = 0;

  function search(): void {
    if (found >= limit) return;

    let bestIndex = -1;
    let bestMask = 0;
    let bestCount = 10;
    for (let index = 0; index < 81; index += 1) {
      if (grid[index] !== 0) continue;
      const mask = candidateMask(masks, index);
      const count = popcount(mask);
      if (count < bestCount) {
        bestIndex = index;
        bestMask = mask;
        bestCount = count;
        if (count <= 1) break;
      }
    }

    if (bestIndex === -1) {
      found += 1;
      return;
    }
    if (bestCount === 0) return;

    let bits = bestMask;
    while (bits) {
      const bit = bits & -bits;
      const digit = Math.log2(bit);
      bits ^= bit;
      place(grid, masks, bestIndex, digit);
      search();
      unplace(grid, masks, bestIndex, digit);
      if (found >= limit) return;
    }
  }

  search();
  return found;
}

export function solve(source: readonly number[]): number[] | null {
  const grid = source.slice();
  const masks = masksFrom(grid);
  let solved: number[] | null = null;

  function search(): void {
    if (solved) return;

    let bestIndex = -1;
    let bestMask = 0;
    let bestCount = 10;
    for (let index = 0; index < 81; index += 1) {
      if (grid[index] !== 0) continue;
      const mask = candidateMask(masks, index);
      const count = popcount(mask);
      if (count < bestCount) {
        bestIndex = index;
        bestMask = mask;
        bestCount = count;
        if (count <= 1) break;
      }
    }

    if (bestIndex === -1) {
      solved = grid.slice();
      return;
    }
    if (bestCount === 0) return;

    let bits = bestMask;
    while (bits) {
      const bit = bits & -bits;
      const digit = Math.log2(bit);
      bits ^= bit;
      place(grid, masks, bestIndex, digit);
      search();
      unplace(grid, masks, bestIndex, digit);
      if (solved) return;
    }
  }

  search();
  return solved;
}

function dig(solution: readonly number[], targetClues: number): number[] | null {
  const puzzle = solution.slice();
  let clues = 81;
  for (const index of shuffledIndexes()) {
    if (clues <= targetClues) break;
    const saved = puzzle[index];
    puzzle[index] = 0;
    if (countSolutions(puzzle, 2) === 1) clues -= 1;
    else puzzle[index] = saved;
  }
  return clues === targetClues ? puzzle : null;
}

export function generate(level: Level): Puzzle {
  const target = CLUES[level];
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const solution = fillGrid();
    const puzzle = dig(solution, target);
    if (puzzle) return { level, puzzle, solution };
  }
  throw new Error("Could not deal a grid.");
}
