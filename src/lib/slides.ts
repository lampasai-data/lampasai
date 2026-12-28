// Presenting without scrolling: the blocks of a page too tall for the screen are
// shared out over several slides, as few as possible and about the same height.

export interface Slide {
  /** Positions of the blocks on the slide. */
  blocks: number[];
  height: number;
}

/**
 * `heights`: one per block, `gap` between two of them, `room` the height of the
 * screen left under the title. `tied[i]`: block i introduces the next one, and
 * they stay together unless that makes something too tall for a screen.
 */
export function shareOut(heights: number[], gap: number, room: number, tied: boolean[] = []): Slide[] {
  const sum = (blocks: number[]) => blocks.reduce((h, i) => h + heights[i], 0) + gap * (blocks.length - 1);
  const units: number[][] = [];
  heights.forEach((_, i) => {
    const last = units[units.length - 1];
    if (last && tied[i - 1] && sum([...last, i]) <= room) last.push(i);
    else units.push([i]);
  });
  if (units.length === 0) return [];
  const span = (from: number, to: number) => sum(units.slice(from, to).flat());

  // The fewest slides, filling each one before starting the next.
  let count = 1;
  for (let i = 0, start = 0; i < units.length; i++) {
    if (i > start && span(start, i + 1) > room) {
      count++;
      start = i;
    }
  }
  // Then, with that many, the split whose tallest slide is the shortest.
  const n = units.length;
  const best = Array.from({ length: count + 1 }, () => Array<number>(n + 1).fill(Infinity));
  const cut = Array.from({ length: count + 1 }, () => Array<number>(n + 1).fill(0));
  best[0][0] = 0;
  for (let k = 1; k <= count; k++)
    for (let end = k; end <= n; end++)
      for (let from = k - 1; from < end; from++) {
        const tallest = Math.max(best[k - 1][from], span(from, end));
        if (tallest < best[k][end]) {
          best[k][end] = tallest;
          cut[k][end] = from;
        }
      }
  const slides: Slide[] = [];
  for (let k = count, end = n; k > 0; k--) {
    const from = cut[k][end];
    slides.unshift({ blocks: units.slice(from, end).flat(), height: span(from, end) });
    end = from;
  }
  return slides;
}
