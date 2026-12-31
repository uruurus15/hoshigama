// バッチ64(21回目・1つ目): 図鑑の未入手一覧の ???カードに、看板の品の場合だけ連鎖の案内を短く出す。
// - chainGuideCard(s, recipeId) は「看板の連鎖: 中間素材あと○個・…」の短い行または null。
//   中間素材の名前とあと○個だけ。手持ちの数・不足の文言・順序のすすめ・ほかの品の名前は出さない。
//   並びは chainGuide の mids の順(詳細パネルと同じ)。
// - 看板以外・3品とも作り終えたら案内は出ない。表示だけの変更。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { chainGuideCard, codexView } from '../src/codex.js';

// Node には document がないため、iconURL 用に canvas の代わりを置く(絵の中身は見ない)
const fakeCtx = new Proxy({}, { get: () => (...args) => fakeCtx, set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx, toDataURL: () => 'data:,' }) };

let n = 0;
const test = (name, fn) => { fn(); n++; };
const fresh = () => G.newGame();
// 一覧の ???カード1枚分を切り出す
const cardFor = (list, id) => {
  const cards = list.split('<div class="card');
  const hit = cards.find(c => c.includes(`data-arg="${id}"`));
  assert.ok(hit, `一覧に ${id} のカードがない`);
  return hit;
};

test('看板以外・3品とも作り終えたら短い行はない', () => {
  const s = fresh();
  assert.equal(chainGuideCard(s, 'veil'), null);
  assert.equal(chainGuideCard(s, 'goldingot'), null);
  assert.equal(chainGuideCard(s, 'moondew'), null);
  s.made.suncharm = 300; s.made.sunstaff = 300; s.made.sunmirror = 300;
  assert.equal(chainGuideCard(s, 'suncharm'), null);
  assert.equal(chainGuideCard(s, 'sunstaff'), null);
  assert.equal(chainGuideCard(s, 'sunmirror'), null);
  const list = codexView(s, { cat: 'unseen', q: '' }).list();
  assert.equal(list.includes('看板の連鎖'), false, '3品とも作り終えたら一覧にも出ない');
});

test('看板3品の短い行は中間素材の名前とあと○個だけ', () => {
  const s = fresh();
  // mids の順は chainGuide と同じ(砂金の延べ・琥珀油・磨き硝子)
  assert.equal(chainGuideCard(s, 'suncharm'), '看板の連鎖: 砂金の延べがあと6個・琥珀油があと3個・磨き硝子があと3個');
  assert.equal(chainGuideCard(s, 'sunstaff'), '看板の連鎖: 砂金の延べがあと6個・磨き硝子があと3個');
  assert.equal(chainGuideCard(s, 'sunmirror'), '看板の連鎖: 砂金の延べがあと6個・琥珀油があと3個');
  for (const id of ['suncharm', 'sunstaff', 'sunmirror']) {
    const t = chainGuideCard(s, id);
    assert.equal(t.includes('手持ち'), false, '手持ちの数は出さない');
    assert.equal(t.includes('足りない分'), false, '不足の文言は出さない');
    assert.equal(t.includes('陽鏡を先に'), false, '順序のすすめは出さない');
    assert.equal(t.includes('陽炎の杖'), false, 'ほかの品の名前は出さない');
    assert.equal(t.includes('陽鏡'), false, 'ほかの品の名前は出さない');
    assert.equal(t.includes('琥珀の耳飾り'), false, 'ほかの品の名前は出さない');
  }
});

test('陽鏡を作り終えたら、磨き硝子は短い行に出ない', () => {
  const s = fresh();
  s.made.sunmirror = 300;
  assert.equal(chainGuideCard(s, 'suncharm'), '看板の連鎖: 砂金の延べがあと3個・琥珀油があと3個');
  assert.equal(chainGuideCard(s, 'sunmirror'), '看板の連鎖: 砂金の延べがあと6個・琥珀油があと3個', '作り終えた品自身も、ほかのまだの品の案内は出る(詳細と同じ)');
});

test('未入手一覧の ???カードに短い行が出て、看板以外には出ない', () => {
  const s = fresh();
  const list = codexView(s, { cat: 'unseen', q: '' }).list();
  const charm = cardFor(list, 'suncharm');
  assert.ok(charm.includes('???'), '未入手は ???');
  assert.ok(charm.includes('第5章ごろ'), '章の目安は残る');
  assert.ok(charm.includes('看板の連鎖: 砂金の延べがあと6個'), '短い行が出る');
  assert.equal(charm.includes('手持ち'), false, 'カードに手持ちの数は出ない');
  assert.equal(charm.includes('陽炎の杖'), false, 'カードにほかの品の名前は出ない');
  assert.equal(cardFor(list, 'veil').includes('看板の連鎖'), false, '看板以外のカードには出ない');
  assert.equal(cardFor(list, 'moondew').includes('看板の連鎖'), false, '素材のカードには出ない');
  // 章の目安は1枚に1つ(短い行が章の数を増やさない)
  const chapters = [...list.matchAll(/第(\d+)章ごろ/g)].map(m => +m[1]);
  const cards = list.match(/data-act="book"/g) || [];
  assert.equal(chapters.length, cards.length, '1枚に1つ章の目安がある');
});

console.log(`test64_codex: ${n}件OK`);
