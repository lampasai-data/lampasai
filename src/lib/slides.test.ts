import { describe, expect, it } from "vitest";
import { shareOut } from "./slides";

const blocks = (...args: Parameters<typeof shareOut>) => shareOut(...args).map((s) => s.blocks);

describe("sharing a page out over several screens", () => {
  it("keeps a page that fits in one piece", () => {
    expect(blocks([100, 100, 100], 20, 340)).toEqual([[0, 1, 2]]);
    expect(blocks([], 20, 340)).toEqual([]);
  });

  it("uses as few slides as possible, about the same height", () => {
    // Filling the first one would give 3 + 1.
    expect(blocks([100, 100, 100, 100], 0, 300)).toEqual([[0, 1], [2, 3]]);
    expect(blocks(Array(9).fill(100), 0, 300)).toHaveLength(3);
  });

  it("keeps a sentence with what it introduces", () => {
    expect(blocks([200, 40, 200], 0, 300, [false, true, false])).toEqual([[0], [1, 2]]);
  });

  it("parts them when together they are too tall, and leaves a giant alone", () => {
    expect(blocks([40, 290, 50], 0, 300, [true, false, false])).toEqual([[0], [1], [2]]);
    expect(blocks([50, 900, 50], 0, 300)).toEqual([[0], [1], [2]]);
  });
});
