// test82_gates — 仕掛けの関門と、主を倒さずに先へ進む遊び方
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { ORDER, LEVERS, FLAMES, GUARDS, GATE_KIND } from '../src/gates.js';
import { autoPlace, evaluate } from '../src/alchemy.js';
import { RECIPES, SKILLS } from '../src/data.js';
import { AREAS, CHAPTERS } from '../src/world.js';
import { explore } from './maps.mjs';
let n = 0; const test = (name, f) => { f(); n++; };

test('灯籠と鳴り石は順どおりで開き、間違えると最初から', () => {
  for (const key of ['lantern', 'bell']) {
    const s = G.newGame(), order = ORDER[key], wrong = (order[1] + 1) % (Math.max(...order) + 1);
    G.pressDevice(s, key, order[0]);
    assert.equal(G.pressDevice(s, key, wrong === order[1] ? wrong + 1 : wrong).reset, true);
    assert.equal(!!G.openGates(s)[key], false);
    for (const i of order) G.pressDevice(s, key, i);
    assert.equal(G.openGates(s)[key], true);
  }
});
test('水門は解け、1回や2回では解けない', () => {
  let best = 9;
  for (let mask = 1; mask < 16; mask++) {
    const lit = Array(FLAMES).fill(1); let c = 0;
    LEVERS.forEach((l, i) => { if (mask >> i & 1) { c++; for (const f of l) lit[f] ^= 1; } });
    if (!lit.some(Boolean)) best = Math.min(best, c);
  }
  assert.equal(best, 3);
  const s = G.newGame(); for (const i of [1, 2, 3]) G.pressDevice(s, 'charmfire', i);
  assert.equal(G.openGates(s).charmfire, true);
});
test('番人は3組しずめると開く。筏は材料を使って組む', () => {
  const s = G.newGame();
  for (let i = 0; i < GUARDS; i++) { assert.equal(!!G.openGates(s).veil, false); G.guardDown(s, 'veil', i); }
  assert.equal(G.openGates(s).veil, true);
  s.inv = []; assert.equal(G.buildRaft(s), false);
  // 筏の材料は、湖の岸で道具なしでも採れる
  for (let i = 0; i < 40 && G.raftStock(s).some(x => x.have < x.need); i++) { G.gather(s, 'r2m0', 'tree', false); G.gather(s, 'r2m0', 'bush', false); }
  const before = s.inv.length;
  assert.equal(G.buildRaft(s), true);
  assert.equal(s.inv.length, before - 7);
});
test('仕掛けの地図には、仕掛けが決まった数ある', () => {
  for (const a of Object.values(AREAS)) if (a.gate) {
    const count = c => a.map.join('').split(c).length - 1, kind = GATE_KIND[a.gate];
    assert.equal(count('D'), { lanterns: 3, chime: 4, levers: 4 }[kind] || 0, a.gate);
    assert.equal(count('M'), kind === 'guards' ? GUARDS : 0, a.gate);
  }
});
test('主を一人も倒さずに、行ける地方の素材で熱よけの靴まで作れる', () => {
  const s = G.newGame();
  assert.equal(explore({ plank: true, lantern: true, raft: true }, {}).has('r3m0'), true);
  s.visited.r3m0 = true;
  assert.equal(G.reach(s), 3);
  assert.equal(G.lookAtGate(s, 'boots'), true);
  s.sp = 5000; s.inv = [];
  for (const k of SKILLS) if (k.eff.recipe && RECIPES[k.eff.recipe].kind === 'material') G.learn(s, k.id);
  for (const i of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) for (const m of ['r3m0', 'r3m1', 'r4m0']) for (const t of ['bush', 'tree', 'rock', 'water']) G.gather(s, m, t, true, () => (i * 0.083 + t.length * 0.011) % 1);
  assert.ok(s.inv.some(i => i.q > 100), '先で採った品は上限100を超える');
  const mids = Object.keys(RECIPES).filter(id => RECIPES[id].kind === 'material' && s.recipes.includes(id));
  for (let round = 0; round < 3; round++) for (const id of mids) { const a = autoPlace(id, G.ingredients(s).filter(i => !RECIPES[i.id]), G.mixOpts(s), 'quality'); if (evaluate(id, a.placements, G.mixOpts(s, a.traits)).ready) G.craft(s, id, a.placements, a.traits); }
  const a = autoPlace('boots', G.ingredients(s), G.mixOpts(s), 'quality');
  const r = G.craft(s, 'boots', a.placements, a.traits);
  assert.ok(r.ok, r.why);
  assert.ok(r.item.q >= RECIPES.boots.need, `品質 ${r.item.q}`);
  assert.equal(s.chapter, 0);
  assert.equal(G.openGates(s).boots, true);
});
test('主はどの順で倒してもよく、倒した数だけ上限の心得が現れる', () => {
  const s = G.newGame();
  let r = G.victory(s, [CHAPTERS[2].boss]);
  assert.equal(s.chapter, 1); assert.equal(r.advanced.boss, 2); assert.equal(G.goalChapter(s), 0);
  r = G.victory(s, [CHAPTERS[0].boss]);
  assert.equal(s.chapter, 2); assert.equal(G.goalChapter(s), 1); assert.equal(s.won, false);
  G.victory(s, [CHAPTERS[8].boss]);
  assert.equal(s.won, true);
});
console.log(`${n} tests OK`);
