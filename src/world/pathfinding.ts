export interface Point { x: number; y: number }
export type Passable = (x: number, y: number) => boolean;
const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** One BFS from the player, preserving the endpoint preference for equal-length routes. */
export function routeToNearest(
  cols: number, rows: number, start: Point, goals: readonly Point[], passable: Passable
): Point[] | null {
  const inBounds = (x: number, y: number) => x >= 0 && x < cols && y >= 0 && y < rows;
  if (!inBounds(start.x, start.y)) return null;
  const id = (x: number, y: number) => y * cols + x, from = id(start.x, start.y);
  const rank = new Map<number, number>();
  for (const [i, point] of goals.entries()) {
    if (!inBounds(point.x, point.y) || !passable(point.x, point.y)) continue;
    const key = id(point.x, point.y);
    if (!rank.has(key)) rank.set(key, i);
  }
  if (!rank.size) return null;
  const prev = new Int32Array(cols * rows).fill(-1);
  const queue = new Int32Array(cols * rows);
  let head = 0, tail = 1, nextDepth = 1, best = -1, bestRank = Infinity;
  prev[from] = from; queue[0] = from;
  while (head < tail) {
    const at = queue[head++];
    const tiedRank = rank.get(at);
    if (tiedRank !== undefined && tiedRank < bestRank) {
      best = at; bestRank = tiedRank;
    }
    if (bestRank !== 0) {
      for (const [dx, dy] of directions) {
        const x = at % cols + dx, y = Math.floor(at / cols) + dy;
        if (!inBounds(x, y)) continue;
        const n = id(x, y);
        if (prev[n] !== -1 || !passable(x, y)) continue;
        prev[n] = at; queue[tail++] = n;
      }
    }
    if (bestRank === 0 || head === nextDepth && best >= 0) break;
    if (head === nextDepth) nextDepth = tail;
  }
  if (best < 0) return null;
  const steps: Point[] = [];
  for (let at = best; at !== from; at = prev[at]) {
    steps.push({x: at % cols, y: Math.floor(at / cols)});
  }
  return steps.reverse();
}
