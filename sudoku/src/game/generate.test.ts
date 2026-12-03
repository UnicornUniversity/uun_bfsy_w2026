import { describe, expect, it } from "vitest";
import { countSolutions, generate, solve, type Level } from "./generate";
import { clashIndexes, isCompleteAndValid } from "./rules";

const LEVELS: [Level, number][] = [
  ["simple", 42],
  ["medium", 32],
  ["difficult", 26],
];

describe("generate", () => {
  it.each(LEVELS)("deals a unique %s puzzle with %i clues", (level, clues) => {
    const dealt = generate(level);
    expect(dealt.puzzle.filter((value) => value !== 0)).toHaveLength(clues);
    dealt.puzzle.forEach((value, index) => {
      if (value !== 0) expect(value).toBe(dealt.solution[index]);
    });
    expect(isCompleteAndValid(dealt.solution)).toBe(true);
    expect(countSolutions(dealt.puzzle)).toBe(1);
    expect(solve(dealt.puzzle)).toEqual(dealt.solution);
  });
});

describe("countSolutions", () => {
  it("stops after two solutions on an empty grid", () => {
    expect(countSolutions(Array(81).fill(0))).toBe(2);
  });

  it("finds one solution for a finished grid", () => {
    const dealt = generate("simple");
    expect(countSolutions(dealt.solution)).toBe(1);
  });
});

describe("clashIndexes", () => {
  it("marks every copy of a repeated digit", () => {
    const values = Array<number>(81).fill(0);
    values[0] = 4;
    values[8] = 4;
    values[27] = 4;
    const clashes = [...clashIndexes(values)].sort((a, b) => a - b);
    expect(clashes).toEqual([0, 8, 27]);
  });

  it("leaves a single digit unmarked", () => {
    const values = Array<number>(81).fill(0);
    values[10] = 7;
    expect(clashIndexes(values).size).toBe(0);
  });
});
