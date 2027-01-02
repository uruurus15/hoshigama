// 地図の通行: 本物の walkable で、全地図をつないで調べる
import assert from 'node:assert/strict';
import { AREAS, CHAPTERS, OBSTACLES } from '../src/world.js';
import { walkable, isNode, tileAt } from '../src/path.js';

/** 持っている物語の品 keys と倒した主 cleared で届く地図と、そこで触れるもの */
export function explore(keys, cleared) {
  const seen = new Set(), maps = new Map(), q = [['atelier', 4, 5]];
  while (q.length) {
    const [a, x, y] = q.pop(), id = a + ':' + x + ',' + y;
    if (seen.has(id)) continue; seen.add(id);
    if (!maps.has(a)) maps.set(a, new Set());
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, c = tileAt(a, nx, ny);
      if (isNode(c) || c === 'P' || c === 'C') { maps.get(a).add(c); continue; }
      if (c === 'B') maps.get(a).add('B');
      if (c === '>' || (c === 'Y' && keys.hollow)) {
        const e = AREAS[a].exits.find(e => e.x === nx && e.y === ny);
        const to = AREAS[e.to], back = to.exits.find(z => z.id === e.entry);
        assert.ok(back, a + ' → ' + e.to + ': 対の出入口がない');
        for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (walkable(e.to, back.x + ex, back.y + ey, keys) && tileAt(e.to, back.x + ex, back.y + ey) !== '>') q.push([e.to, back.x + ex, back.y + ey]);
        continue;
      }
      if (walkable(a, nx, ny, keys)) q.push([a, nx, ny]);
    }
  }
  return maps;
}
const keys = {}, cleared = {};
for (const [i, ch] of CHAPTERS.entries()) {
  const before = explore(keys, cleared);
  assert.ok(before.has(ch.gateArea), ch.title + ': 仕掛けの地図に行けない');
  assert.ok(!before.has(ch.area), ch.title + ': 品がなくても主の地図に行ける');
  for (const c of 'btrwP') assert.ok(before.get(ch.gateArea).has(c), ch.gateArea + ': 仕掛けの手前に ' + c + ' がない');
  keys[ch.key] = true;
  const after = explore(keys, cleared);
  assert.ok(after.get(ch.area)?.has('B'), ch.title + ': 主に届かない');
  cleared[ch.boss] = true;
}
const main = explore(keys, cleared), side = Object.keys(AREAS).filter(a => a.startsWith('s') || a === 'f0');
assert.equal(main.size, Object.keys(AREAS).length - side.length, '道具なしで本編が全部通れる(寄り道は閉じている): ' + Object.keys(AREAS).filter(a => !main.has(a)));
for (const [id, a] of Object.entries(AREAS)) if (a.barrier) keys['o:' + id] = true;
keys.hollow = true;
const all = explore(keys, cleared);
assert.equal(all.size, Object.keys(AREAS).length, '届かない地図: ' + Object.keys(AREAS).filter(a => !all.has(a)));
for (const [a, got] of all) for (const c of 'btrwP') assert.ok(got.has(c), a + ': ' + c + ' に届かない');
for (const [id, a] of Object.entries(AREAS)) if (a.enemies.length) assert.ok(a.map.join('').split('E').length - 1 >= 3, id + ': 道中の敵が少なすぎる');
for (const [id, a] of Object.entries(AREAS)) if (id !== 'atelier') assert.ok(all.get(id).has('C'), id + ': 宝箱に届かない');
// 洞穴の光の差す採取点は3つあり、奥にある
assert.equal(AREAS.c1.soft.length, 3, '光の差す採取点');
for (const k of AREAS.c1.soft) assert.ok(+k.split(',')[1] < AREAS.c1.map.length / 2, '光の差す採取点が手前すぎる: ' + k);
console.log('maps OK', all.size);
