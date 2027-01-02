// path.js — 通れるかどうかと道探し(画面に依存しない)
import { AREAS } from './world.js';

export const BLOCK = 'T#~HhPCXUZDQWLONKY';
/**
 * 身を守る品があれば、どこでも通れる地形。water = 舟板、lava = 熱よけの靴、air = 風渡りの羽。
 * 急流 'W' はどの品でも通れない(凍らせた 'I' の所だけ渡れる)。
 */
export function terrainOf(areaId, c) {
  const a = AREAS[areaId], look = a.look || a.theme;
  if (c === 'Z') return 'lava';
  if (c === 'X') return 'air';
  if (c !== '~') return null;
  return look === 'volcano' ? 'lava' : look === 'cloud' ? 'air' : 'water';
}
export const isObstacle = c => !!c && 'RVIF'.includes(c);
export const tileAt = (areaId, x, y) => AREAS[areaId].map[y]?.[x] ?? '#';
export const isNode = c => 'btrw'.includes(c);
/** 通れるか。open = 持っている物語の品 */
export function walkable(areaId, x, y, open) {
  const c = tileAt(areaId, x, y);
  const t = terrainOf(areaId, c);
  if (t) return !!open['o:+' + t];
  if (BLOCK.includes(c)) return false;
  if (c === 'F' && open['o:+air']) return true;
  if (c === 'G') return !!open[AREAS[areaId].gate];
  if (isObstacle(c)) return !!open['o:' + areaId];
  return true;
}
/** (sx,sy) から目的地(ふさがれた目的地ならその隣)までの道 */
export function findPath(areaId, sx, sy, tx, ty, open) {
  const map = AREAS[areaId].map, W = map[0].length, H = map.length, key = (x, y) => y * W + x;
  const goalSolid = !walkable(areaId, tx, ty, open) || isNode(tileAt(areaId, tx, ty));
  const done = (x, y) => (goalSolid ? Math.abs(x - tx) + Math.abs(y - ty) === 1 : x === tx && y === ty);
  const prev = new Map([[key(sx, sy), null]]), q = [[sx, sy]];
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    if (done(x, y)) { const path = []; let c = key(x, y); while (prev.get(c) !== null) { path.unshift([c % W, Math.floor(c / W)]); c = prev.get(c); } return path; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || ny >= H || nx >= W || prev.has(key(nx, ny)) || !walkable(areaId, nx, ny, open) || isNode(tileAt(areaId, nx, ny))) continue;
      if (map[ny][nx] === '>' && !(nx === tx && ny === ty)) continue;
      prev.set(key(nx, ny), key(x, y)); q.push([nx, ny]);
    }
  }
  return null;
}
