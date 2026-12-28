// バッチ65(21回目・2つ目): 未入手一覧の検索語に、レシピの環で要る品の名前とひらめき品の名前を入れる。
// - 検索語は環の need の名前(needLabel。分類の場合は分類名)と r.spark の名前。素材には環がないので対象外。
// - 品自身の隠れた名前では当たらない(「砂金の延べ」で砂金の延べそのものの ???カードは出ない)。
//   「磨き硝子なら陽鏡だけ」は看板3品の中での話で、環で磨き硝子を要るほかの未入手レシピも方針どおり引ける。
// - 見つからないときの文言に「要る素材の名前」を入れ、placeholder は未入手の絞り込みのときだけ変える。
// - 既存の検索(第○章ごろ・採れる・落とす)は引き続き動く。表示と検索だけの変更。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { ringSearchWords, codexView } from '../src/codex.js';

// Node には document がないため、iconURL 用に canvas の代わりを置く(絵の中身は見ない)
const fakeCtx = new Proxy({}, { get: () => (...args) => fakeCtx, set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx, toDataURL: () => 'data:,' }) };

let n = 0;
const test = (name, fn) => { fn(); n++; };
const fresh = () => G.newGame();
const argsOf = list => [...list.matchAll(/data-arg="([^"]+)"/g)].map(m => m[1]);
const unseenList = (s, q) => codexView(s, { cat: 'unseen', q }).list();

test('ringSearchWords は環で要る品とひらめき品の名前で、品自身の名前は入れない', () => {
  const charm = ringSearchWords('suncharm');
  assert.ok(charm.includes('砂金の延べ'), `環の砂金の延べ: ${charm}`);
  assert.ok(charm.includes('香料'), `分類は分類名: ${charm}`);
  assert.equal(charm.includes('琥珀の耳飾り'), false, '品自身の名前は入れない');
  const ingot = ringSearchWords('goldingot');
  assert.ok(ingot.includes('琥珀油'), `環の琥珀油: ${ingot}`);
  assert.equal(ingot.includes('砂金の延べ'), false, '砂金の延べ自身の名前では当たらない');
  assert.deepEqual(ringSearchWords('moondew'), [], '素材には環がない');
  assert.ok(ringSearchWords('cyc_brick').includes('めぐり砂'), 'ひらめき品の名前も入る');
});

test('「砂金の延べ」で環で要る未入手の品が出て、砂金の延べそのものは出ない', () => {
  const s = fresh();
  const ids = argsOf(unseenList(s, '砂金の延べ'));
  for (const id of ['suncharm', 'sunstaff', 'sunmirror']) assert.ok(ids.includes(id), `看板の ${id} が出る`);
  assert.equal(ids.includes('goldingot'), false, '砂金の延べそのものの ???カードは名前で当たらない');
  assert.ok(ids.includes('sandblade'), '環で要るほかの未入手レシピも引ける');
  assert.equal(ids.includes('moondew'), false, '関係ない品は出ない');
});

test('「磨き硝子」で陽鏡が出て、ほかの看板の品と磨き硝子そのものは出ない', () => {
  const s = fresh();
  const ids = argsOf(unseenList(s, '磨き硝子'));
  assert.ok(ids.includes('sunmirror'), '陽鏡が出る');
  assert.equal(ids.includes('suncharm'), false, '看板のほかの品は出ない');
  assert.equal(ids.includes('sunstaff'), false, '看板のほかの品は出ない');
  assert.equal(ids.includes('lens'), false, '磨き硝子そのものの ???カードは名前で当たらない');
});

test('ひらめき品の名前でも引けて、ひらめき品そのものは名前で当たらない', () => {
  const s = fresh();
  const ids = argsOf(unseenList(s, 'めぐり砂'));
  assert.ok(ids.includes('cyc_brick'), 'ひらめき品の名前でレシピが出る');
  assert.equal(ids.includes('y4_0'), false, 'めぐり砂そのものの ???カードは名前で当たらない');
});

test('分類名でも引ける', () => {
  const s = fresh();
  const ids = argsOf(unseenList(s, '輝石'));
  assert.ok(ids.includes('sunmirror'), '環に輝石の分類を要る陽鏡が出る');
  assert.equal(ids.includes('suncharm'), false, '環に輝石を要らない品は出ない');
});

test('既存の検索は引き続き動き、見つからないときの文言が変わる', () => {
  const s = fresh();
  const rain = unseenList(s, '雨のときだけ');
  assert.ok(rain.includes('???'), '雨の条件の品が見つかる');
  assert.ok(rain.includes('第2章ごろ'), 'めぐりの露が見つかる');
  assert.ok(unseenList(s, '第5章ごろ').includes('???'), '章の目安でも探せる');
  assert.ok(unseenList(s, '落とす').includes('???'), '落とすでも探せる');
  const none = unseenList(s, '存在しない言葉xyz');
  assert.ok(none.includes('見つからない'), '一致なしの文言が出る');
  assert.ok(none.includes('要る素材の名前'), '見つからないときの文言に要る素材の名前が入る');
});

test('placeholder は未入手の絞り込みのときだけ変わる', () => {
  const s = fresh();
  const unseenHtml = codexView(s, { cat: 'unseen', q: '' }).html;
  assert.ok(unseenHtml.includes('placeholder="名前・分類・敵・場所・要る素材で探す"'), '未入手では要る素材が入る');
  const allHtml = codexView(s, { cat: 'all', q: '' }).html;
  assert.ok(allHtml.includes('placeholder="名前・分類・敵・場所で探す"'), '見た品の一覧では従来のまま');
  assert.equal(allHtml.includes('要る素材'), false, '見た品の一覧では要る素材は出ない');
  const traitHtml = codexView(s, { tmode: 'trait', tcat: 'all', trank: '', q: '' }).html;
  assert.ok(traitHtml.includes('placeholder="名前・効果・分類で探す"'), '特性の一覧は従来のまま');
});

console.log(`test65_codex: ${n}件OK`);
