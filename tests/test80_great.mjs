// tests/test80_great.mjs — 新しい調合の心得「仕上げの技」(大成功のしきい値を下げる)
// - 大成功はこれまで品質が上限を30以上あふれた調合だけだった。心得で要るあふれが10ずつ少なくなる(2段で10まで)
// - util の心得を2段追加(great1: SP70・第3章から、great2: SP200・第6章から・great1 が前提)
// - evaluate の great 判定は opts.greatCut(既定30)で決まり、mixOpts が bonuses(s).great から渡す。craft() の大成功のごほうび(中間素材+1・SP 1.5倍)はそのまま
// - セーブへの追加項目なし。自動プレイは心得を固定のリストでしか買わないため結果は変わらない(絞り込み自動プレイで diff 確認)
// node tests/test80_great.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { SKILLS, MATERIALS, RECIPES } from '../src/data.js';
// 実物の持ち物で autoPlace の配置を作る(craft のテスト用。手組みの配置だと後の環が
// つながっていないことがあり、craft が通らないため test.mjs と同じく autoPlace を使う)
import { evaluate, fits, autoPlace } from '../src/alchemy.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
// 各環に合う採取素材を1個ずつ選ぶ(test59 と同じ作り方)
const base = (recipeId, q) => RECIPES[recipeId].rings.map((r, i) => {
  const id = Object.keys(MATERIALS).find(id => fits(r, id));
  return { ring: i, item: { uid: 'u' + i, id, q, traits: [] } };
});
// 実物の持ち物で autoPlace の配置を作る(craft のテスト用)
const stockUp = (s, q) => {
  for (const id of ['dew', 'sunleaf', 'redberry', 'twig', 'pebble', 'flint']) for (let i = 0; i < 6; i++) s.inv.push({ uid: s.uid++, id, q, traits: [] });
};

test('心得の定義: great1・great2 は術の組で、段ごとに要るあふれが10少なくなる', () => {
  const g1 = SKILLS.find(k => k.id === 'great1'), g2 = SKILLS.find(k => k.id === 'great2');
  assert.ok(g1 && g2);
  assert.equal(g1.name, '仕上げの技');
  assert.equal(g1.cost, 70); assert.equal(g1.ch, 2); assert.equal(g1.req, null); assert.equal(g1.group, 'art');
  assert.deepEqual(g1.eff, { great: 10 });
  assert.equal(g2.name, '仕上げの技 2');
  assert.equal(g2.cost, 200); assert.equal(g2.ch, 5); assert.equal(g2.req, 'great1');
  assert.deepEqual(g2.eff, { great: 10 });
  // 心得の総額は 13,271 + 70 + 200 = 13,541 SP
  assert.equal(SKILLS.reduce((a, k) => a + k.cost, 0), 13541);
});

test('bonuses.great は段ごとに 10 ずつ増える。習得の門(章・前提・SP)は既存の learn の仕組みどおり', () => {
  const s = G.newGame();
  assert.equal(G.bonuses(s).great, 0, 'はじめはしきい値 30 のまま');
  assert.equal(G.skillState(s, SKILLS.find(k => k.id === 'great1')), 'locked', '第2章ではまだ取れない');
  assert.equal(G.learn(s, 'great1'), false);
  s.chapter = 2; s.sp = 1000;
  assert.equal(G.skillState(s, SKILLS.find(k => k.id === 'great1')), 'can');
  assert.equal(G.learn(s, 'great1'), true);
  assert.equal(s.sp, 930, 'SP 70 を使う');
  assert.equal(G.bonuses(s).great, 10);
  assert.equal(G.learn(s, 'great1'), false, '二度取りはできない');
  const g2 = SKILLS.find(k => k.id === 'great2');
  assert.equal(G.skillState(s, g2), 'locked', '第3章では great2 はまだ取れない');
  s.chapter = 5;
  assert.equal(G.skillState(s, g2), 'can', '第6章から取れる');
  assert.equal(G.learn(s, 'great2'), true);
  assert.equal(G.bonuses(s).great, 20, '2段で要るあふれが20少なくなる');
  // 前提なしでは great2 は取れない
  const t = G.newGame(); t.chapter = 5; t.sp = 1000;
  assert.equal(G.skillState(t, g2), 'need');
  assert.equal(G.learn(t, 'great2'), false);
  assert.equal(G.bonuses(t).great, 0);
  // SP が足りなければ取れない
  const u = G.newGame(); u.chapter = 2; u.sp = 69;
  assert.equal(G.skillState(u, SKILLS.find(k => k.id === 'great1')), 'poor');
  assert.equal(G.learn(u, 'great1'), false);
});

test('evaluate の great 判定は greatCut で決まる(既定30)。over は raw - 心得の上限', () => {
  // neutral q=119: raw 125・cut 25。salve q=119: raw 119・cut 19(実測)
  const n119 = base('neutral', 119), s119 = base('salve', 119);
  assert.equal(evaluate('neutral', n119, { cap: 100, chapter: 0 }).over, 25);
  assert.equal(evaluate('salve', s119, { cap: 100, chapter: 0 }).over, 19);
  // しきい値30ではどちらも大成功にならない
  assert.equal(evaluate('neutral', n119, { cap: 100, chapter: 0 }).great, false);
  assert.equal(evaluate('salve', s119, { cap: 100, chapter: 0 }).great, false);
  // 1段(しきい値20): cut 25 は大成功、cut 19 はならない
  assert.equal(evaluate('neutral', n119, { cap: 100, chapter: 0, greatCut: 20 }).great, true);
  assert.equal(evaluate('salve', s119, { cap: 100, chapter: 0, greatCut: 20 }).great, false);
  // 2段(しきい値10): どちらも大成功
  assert.equal(evaluate('neutral', n119, { cap: 100, chapter: 0, greatCut: 10 }).great, true);
  assert.equal(evaluate('salve', s119, { cap: 100, chapter: 0, greatCut: 10 }).great, true);
  // 境界: cut ちょうど10で大成功、cut 9ではならない
  const s110 = base('salve', 110); // raw 110・cut 10
  const n110 = base('neutral', 110); // raw 116・cut 16
  assert.equal(evaluate('salve', s110, { cap: 100, chapter: 0, greatCut: 10 }).over, 10);
  assert.equal(evaluate('salve', s110, { cap: 100, chapter: 0, greatCut: 10 }).great, true);
  assert.equal(evaluate('salve', s110, { cap: 100, chapter: 0, greatCut: 11 }).great, false);
  assert.equal(evaluate('neutral', n110, { cap: 100, chapter: 0, greatCut: 20 }).great, false, 'cut 16 はしきい値20に届かない');
  assert.equal(evaluate('neutral', n110, { cap: 100, chapter: 0, greatCut: 10 }).great, true);
});

test('mixOpts は bonuses(s).great から greatCut を渡す(なし30・1段20・2段10)', () => {
  const s = G.newGame();
  assert.equal(G.mixOpts(s).greatCut, 30);
  assert.equal(G.mixOpts(s).cap, 100);
  s.skills = ['great1'];
  assert.equal(G.mixOpts(s).greatCut, 20);
  s.skills = ['great1', 'great2'];
  assert.equal(G.mixOpts(s).greatCut, 10);
  // mixOpts のほかの値は変わらない
  assert.equal(G.mixOpts(s).cap, 100);
  assert.equal(G.mixOpts(s).extraUses, 0);
});

test('craft: 中間素材は cut 25 で great1 なら大成功になり、もう1個できる', () => {
  // autoPlace で neutral q=105: raw 125・cut 25・ready(実測)
  const s = G.newGame(); // 第1章・上限100。neutral ははじめから覚えている中間素材
  stockUp(s, 105);
  const a = autoPlace('neutral', G.ingredients(s), G.mixOpts(s));
  const ev = evaluate('neutral', a.placements, G.mixOpts(s, a.traits));
  assert.equal(ev.over, 25);
  assert.equal(ev.great, false, '心得なしでは cut 25 は大成功にならない');
  const r = G.craft(s, 'neutral', a.placements, a.traits);
  assert.ok(r.ok && !r.great, r.why);
  assert.equal(r.count, G.makeCount(s, 'neutral', ev), '大成功でなければ makeCount どおり(環の効果で3個より増えることもある)');
  const t = G.newGame();
  t.skills = ['great1'];
  stockUp(t, 105);
  const b = autoPlace('neutral', G.ingredients(t), G.mixOpts(t));
  const ev2 = evaluate('neutral', b.placements, G.mixOpts(t, b.traits));
  assert.equal(ev2.over, 25);
  assert.ok(ev2.great, 'great1 なら cut 25 が大成功になる');
  const r2 = G.craft(t, 'neutral', b.placements, b.traits);
  assert.ok(r2.ok && r2.great, r2.why);
  assert.equal(r2.count, G.makeCount(t, 'neutral', ev2) + 1, '大成功で中間素材がもう1個');
  assert.equal(r2.count, G.makeCount(s, 'neutral', ev) + 1, '大成功の分だけ1個多い');
});

test('craft: ほかの品は cut 15 で great1 では大成功にならず、great2 なら SP 1.5倍になる', () => {
  // autoPlace で salve q=115: raw 115・cut 15・ready(実測)
  const s = G.newGame(); s.recipes.push('salve');
  s.skills = ['great1'];
  stockUp(s, 115);
  const a = autoPlace('salve', G.ingredients(s), G.mixOpts(s));
  assert.equal(evaluate('salve', a.placements, G.mixOpts(s, a.traits)).over, 15);
  assert.equal(evaluate('salve', a.placements, G.mixOpts(s, a.traits)).great, false, 'great1 では cut 15 は大成功にならない');
  const plain = G.spFor(s, 'salve', 100); // craft の前に計算する(craft すると made が付き、初回の +18 が消える)
  const r = G.craft(s, 'salve', a.placements, a.traits);
  assert.ok(r.ok && !r.great, r.why);
  assert.equal(r.sp, plain, '大成功でなければ SP はそのまま');
  const t = G.newGame(); t.recipes.push('salve');
  t.skills = ['great1', 'great2'];
  stockUp(t, 115);
  const b = autoPlace('salve', G.ingredients(t), G.mixOpts(t));
  assert.ok(evaluate('salve', b.placements, G.mixOpts(t, b.traits)).great, 'great2 なら cut 15 が大成功になる');
  const exp = Math.round(G.spFor(t, 'salve', 100) * 1.5);
  const r2 = G.craft(t, 'salve', b.placements, b.traits);
  assert.ok(r2.ok && r2.great, r2.why);
  assert.equal(r2.sp, exp, '大成功で SP が1.5倍になる');
});

test('あふれが0の調合では心得があっても大成功にならない', () => {
  const s = G.newGame(); s.skills = ['great1', 'great2'];
  const ev = evaluate('salve', base('salve', 100), { cap: 999, chapter: 8, greatCut: 10 });
  assert.equal(ev.over, 0);
  assert.equal(ev.great, false);
  assert.equal(evaluate('neutral', [], { cap: 100, greatCut: 10 }).great, false, '投入なしでも大成功にならない');
});

test('旧セーブを読み直しても greatCut は 30 のまま。あとから心得を取ると効く', () => {
  const s = G.newGame();
  const loaded = G.load(JSON.stringify(s));
  assert.equal(G.bonuses(loaded).great, 0);
  assert.equal(G.mixOpts(loaded).greatCut, 30);
  loaded.chapter = 2; loaded.sp = 1000;
  assert.equal(G.learn(loaded, 'great1'), true);
  assert.equal(G.mixOpts(loaded).greatCut, 20);
});

console.log(`test80_great: ${n} tests passed`);
