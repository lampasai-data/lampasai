type Point = [number, number];

/**
 * SVG path of a smooth curve through every point. The slopes are limited so
 * that the curve never goes above or below the data (monotone cubic).
 * `from` starts it at a later point, to redraw the end in another colour.
 */
export function smoothPath(points: Point[], from = 0) {
  const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const tangent = points.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === points.length - 1) return slope[i - 1];
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  const n = (v: number) => Number(v.toFixed(1));
  return points.slice(from).reduce((path, [x, y], k) => {
    if (k === 0) return `M${n(x)} ${n(y)}`;
    const i = from + k;
    const [px, py] = points[i - 1];
    const third = (x - px) / 3;
    return `${path}C${n(px + third)} ${n(py + tangent[i - 1] * third)} ${n(x - third)} ${n(y - tangent[i] * third)} ${n(x)} ${n(y)}`;
  }, "");
}
