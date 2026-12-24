/**
 * A thin limb with a round bend at its joints and a tapering end, as an
 * outline to fill (doc 14, "The rig": legs and antennae seen from close;
 * T325). Nothing here draws.
 */

/** A point of the limb's middle line, and how wide it is there. */
export type LimbPoint = readonly [x: number, y: number, wide: number];

/** The same line with its corners cut, `times` over: both ends stay where they are. */
export function rounded(points: readonly LimbPoint[], times = 2): LimbPoint[] {
  let line = [...points];
  for (let time = 0; time < times; time++) {
    const next: LimbPoint[] = [line[0] as LimbPoint];
    for (let index = 0; index < line.length - 1; index++) {
      const [ax, ay, aw] = line[index] as LimbPoint;
      const [bx, by, bw] = line[index + 1] as LimbPoint;
      const at = (share: number): LimbPoint => [
        ax + (bx - ax) * share,
        ay + (by - ay) * share,
        aw + (bw - aw) * share,
      ];
      if (index > 0) next.push(at(0.25));
      if (index < line.length - 2) next.push(at(0.75));
    }
    next.push(line[line.length - 1] as LimbPoint);
    line = next;
  }
  return line;
}

/** The edges of a limb along `points`: down one side, and back up the other. */
export function ribbon(points: readonly LimbPoint[]): { x: number; y: number }[] {
  const left: { x: number; y: number }[] = [];
  const right: { x: number; y: number }[] = [];
  points.forEach(([x, y, wide], index) => {
    const [ax, ay] = points[Math.max(0, index - 1)] as LimbPoint;
    const [bx, by] = points[Math.min(points.length - 1, index + 1)] as LimbPoint;
    const length = Math.hypot(bx - ax, by - ay) || 1;
    const nx = (-(by - ay) / length) * (wide / 2);
    const ny = ((bx - ax) / length) * (wide / 2);
    left.push({ x: x + nx, y: y + ny });
    right.push({ x: x - nx, y: y - ny });
  });
  return [...left, ...right.reverse()];
}
