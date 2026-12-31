// バッチ60(19回目・2つ目): レシピを跨いだ指定素材の消費の案内。
// - chainGuide(s, recipeId): 看板の3品(琥珀の耳飾り・陽炎の杖・陽鏡)のうち、
//   まだ作っていない品に必須の環で要る中間素材を、段最大の場合の個数(手持ちで
//   いちばん品質の高いものでの目安)と手持ちの数で返す。表示だけの計算で、
//   品質・段・素材の消費の規則は変えない。実測: 金の延べの環はしきい値[4,8,12]で
//   1個の雷属性値は品質0で4・350で6・850で8。品質350以上なら1品あたり2個で
//   段最大、3品合計で6個(金の延べは1回の調合で2個できるので3回分)。
// - 看板以外のレシピや、3品とも作り終えた場合は null。
import assert from 'node:assert/strict';
import { newGame, chainGuide, chainGuideText } from '../src/game.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const stock = (s, id, q, count) => { for (let i = 0; i < count; i++) s.inv.push({ uid: s.uid++, id, q, traits: [] }); };
const mid = (g, id) => g.mids.find(m => m.id === id);

test('看板以外のレシピでは案内はない', () => {
  const s = newGame();
  assert.equal(chainGuide(s, 'goldingot'), null);
  assert.equal(chainGuide(s, 'veil'), null);
});

test('3品とも作り終えたら案内はない', () => {
  const s = newGame();
  s.made.suncharm = 300; s.made.sunstaff = 300; s.made.sunmirror = 300;
  assert.equal(chainGuide(s, 'suncharm'), null);
});

test('在庫なし: ほかの2品に要る中間素材が、素の属性値での目安で出る', () => {
  const s = newGame();
  const g = chainGuide(s, 'suncharm');
  assert.deepEqual(g.others.map(o => o.id), ['sunstaff', 'sunmirror']);
  // 金の延べ: 陽炎の杖3個+陽鏡3個(素の雷4でしきい値12まで3個)。磨き硝子・琥珀油も各3個。
  assert.equal(mid(g, 'goldingot').need, 6);
  assert.equal(mid(g, 'goldingot').have, 0);
  assert.equal(mid(g, 'goldingot').short, true);
  assert.equal(mid(g, 'lens').need, 3);
  assert.equal(mid(g, 'amberoil').need, 3);
  assert.deepEqual(mid(g, 'goldingot').items, ['sunstaff', 'sunmirror']);
});

test('高品質の在庫があれば、要る個数は少なくなる', () => {
  const s = newGame();
  stock(s, 'goldingot', 900, 2);
  const g = chainGuide(s, 'suncharm');
  // 金の延べq900は雷8なので、1品あたり2個で段最大。合計4個、手持ち2個で足りない。
  assert.equal(mid(g, 'goldingot').need, 4);
  assert.equal(mid(g, 'goldingot').have, 2);
  assert.equal(mid(g, 'goldingot').short, true);
  stock(s, 'goldingot', 900, 4);
  const g2 = chainGuide(s, 'suncharm');
  assert.equal(mid(g2, 'goldingot').need, 4);
  assert.equal(mid(g2, 'goldingot').have, 6);
  assert.equal(mid(g2, 'goldingot').short, false);
});

test('陽鏡を作り終えたら、磨き硝子は案内に出ない', () => {
  const s = newGame();
  s.made.sunmirror = 300;
  stock(s, 'goldingot', 900, 1); stock(s, 'amberoil', 900, 1);
  const g = chainGuide(s, 'suncharm');
  assert.deepEqual(g.others.map(o => o.id), ['sunstaff']);
  assert.equal(mid(g, 'goldingot').need, 2);
  assert.equal(mid(g, 'amberoil').need, 2);
  assert.equal(mid(g, 'lens'), undefined);
});

test('陽鏡を作るときの案内は、装備の2品に要る分だけになる', () => {
  const s = newGame();
  const g = chainGuide(s, 'sunmirror');
  assert.deepEqual(g.others.map(o => o.id), ['suncharm', 'sunstaff']);
  assert.equal(mid(g, 'goldingot').need, 6);
  assert.equal(mid(g, 'lens'), undefined, '磨き硝子は陽鏡自身の分なので、ほかの品の案内には出ないこと');
  assert.equal(mid(g, 'amberoil').need, 3);
});

test('案内文: 在庫なしでは足りない旨と陽鏡を先に作るすすめが出る', () => {
  const s = newGame();
  const t = chainGuideText(s, 'suncharm');
  assert.equal(t.short, true);
  assert.equal(t.order, true, '陽鏡がまだで装備を作るときは順序のすすめが出ること');
  assert.ok(t.main.includes('まだの看板「陽炎の杖」「陽鏡」'), t.main);
  assert.ok(t.main.includes('金の延べがあと6個(手持ち0個)'), t.main);
  assert.ok(t.main.includes('足りない分は中間素材を調合すれば補える'), t.main);
});

test('案内文: 在庫が足りていれば不足の文言は出ず、陽鏡を作るときはすすめも出ない', () => {
  const s = newGame();
  stock(s, 'goldingot', 900, 6); stock(s, 'lens', 900, 3); stock(s, 'amberoil', 900, 3);
  const t = chainGuideText(s, 'suncharm');
  assert.equal(t.short, false);
  assert.ok(!t.main.includes('足りない分は'), t.main);
  assert.equal(chainGuideText(s, 'sunmirror').order, false, '陽鏡自身を作るときはすすめは出ないこと');
  assert.equal(chainGuideText(s, 'veil'), null, '看板以外は文言もないこと');
});

test('案内文: この調合で使う分を引いた残りが出る', () => {
  const s = newGame();
  stock(s, 'goldingot', 900, 6); stock(s, 'lens', 900, 3); stock(s, 'amberoil', 900, 3);
  const t = chainGuideText(s, 'suncharm', { goldingot: 6 });
  assert.ok(t.main.includes('金の延べがあと4個(手持ち6個・この調合で6個使うと残り0個)'), t.main);
  assert.equal(t.short, true, '使い切ると残りの品の分が足りなくなること');
});

console.log(`test60_guide: ${n}件OK`);
