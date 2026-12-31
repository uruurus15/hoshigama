// バッチ63(20回目・3つ目): 図鑑に看板3品の連鎖の案内。
// - まだ作っていない看板の品の図鑑の詳細(未入手ならヒント、作り終えた品なら詳細)に、
//   ほかのまだ作っていない看板の品に要る中間素材を、段最大の場合の個数と手持ちの数で出す。
//   計算は chainGuide のままで、表示だけの変更。品質・段・素材の消費の規則は変えない。
// - 品の名前はレシピを知っているものだけ出し、まだのものは「第N章ごろにひらめく品」でまとめる
//   (未入手の品のヒントの流儀と同じ)。陽鏡を先に作るすすめは、陽鏡のレシピを知っているときだけ。
// - 3品とも作り終えたら案内は出ない。看板以外の品には出ない。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { chainGuideHint, chainGuideHtml, unseenDetail, detail, codexView } from '../src/codex.js';

// Node には document がないため、iconURL 用に canvas の代わりを置く(絵の中身は見ない)
const fakeCtx = new Proxy({}, { get: () => (...args) => fakeCtx, set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx, toDataURL: () => 'data:,' }) };

let n = 0;
const test = (name, fn) => { fn(); n++; };
const fresh = () => G.newGame();
const stock = (s, id, q, count) => { for (let i = 0; i < count; i++) s.inv.push({ uid: s.uid++, id, q, traits: [] }); };
const learn = (s, ...ids) => { for (const id of ids) if (!s.recipes.includes(id)) s.recipes.push(id); };

test('看板以外・3品とも作り終えたら案内はない', () => {
  const s = fresh();
  assert.equal(chainGuideHint(s, 'veil'), null);
  assert.equal(chainGuideHint(s, 'goldingot'), null);
  assert.equal(chainGuideHtml(s, 'veil'), '');
  assert.ok(!unseenDetail(s, 'moondew').includes('看板の3品の連鎖'), '看板以外の未入手の品には出ない');
  s.made.suncharm = 300; s.made.sunstaff = 300; s.made.sunmirror = 300;
  assert.equal(chainGuideHint(s, 'suncharm'), null);
  assert.equal(chainGuideHtml(s, 'suncharm'), '');
  assert.ok(!detail(s, 'suncharm').includes('看板の3品の連鎖'), '3品とも作り終えたら詳細にも出ない');
});

test('未入手・レシピ未習得: 中間素材の目安が出て、ほかの品の名前は出ない', () => {
  const s = fresh();
  const t = chainGuideHint(s, 'suncharm');
  assert.ok(t, '案内がある');
  assert.ok(t.text.includes('金の延べがあと6個(手持ち0個)'), t.text);
  assert.ok(t.text.includes('磨き硝子があと3個(手持ち0個)'), t.text);
  assert.ok(t.text.includes('琥珀油があと3個(手持ち0個)'), t.text);
  assert.ok(t.text.includes('足りない分は中間素材を調合すれば補える'), t.text);
  assert.ok(t.text.includes('第5章ごろにひらめく品が2品'), `まだの品は章の目安でまとめる: ${t.text}`);
  assert.equal(t.text.includes('陽炎の杖'), false, 'レシピを知らない品の名前は出ない');
  assert.equal(t.text.includes('陽鏡'), false, 'レシピを知らない品の名前は出ない');
  assert.equal(t.order, false, '陽鏡のレシピを知らなければ順序のすすめは出ない');
  const html = unseenDetail(s, 'suncharm');
  assert.ok(html.includes('看板の3品の連鎖'), '未入手の品のヒントに案内が出る');
  assert.ok(html.includes('金の延べがあと6個(手持ち0個)'), 'ヒントに中間素材の目安が出る');
  assert.equal(html.includes('陽炎の杖'), false, 'ヒントにほかの品の名前は出ない');
  assert.equal(html.includes('陽鏡を先に'), false, 'ヒントに陽鏡の名前のすすめは出ない');
  assert.ok(html.includes('第5章ごろにひらめく品'), 'ヒントの流儀どおり章の目安が出る');
});

test('レシピを覚えたら名前が出て、陽鏡を先に作るすすめも出る', () => {
  const s = fresh();
  learn(s, 'sunstaff', 'sunmirror');
  const t = chainGuideHint(s, 'suncharm');
  assert.ok(t.text.includes('まだの看板「陽炎の杖」「陽鏡」には、'), t.text);
  assert.equal(t.order, true, '陽鏡がまだで装備を作るときは順序のすすめが出る');
  const html = unseenDetail(s, 'suncharm');
  assert.ok(html.includes('陽鏡は戦いの道具で、主との戦いで要る'), '陽鏡を先に作るすすめが出る');
  assert.equal(chainGuideHint(s, 'sunmirror').order, false, '陽鏡自身の案内にはすすめは出ない');
  // 片方だけ覚えたら、覚えた品は名前、まだの品は章の目安
  const s2 = fresh();
  learn(s2, 'sunstaff');
  const t2 = chainGuideHint(s2, 'suncharm');
  assert.ok(t2.text.includes('「陽炎の杖」のほか、第5章ごろにひらめく品が1品ある'), t2.text);
  assert.equal(t2.order, false, '陽鏡のレシピを知らなければすすめは出ない');
});

test('陽鏡を作り終えたら、磨き硝子は案内に出ない', () => {
  const s = fresh();
  s.made.sunmirror = 300;
  const t = chainGuideHint(s, 'suncharm');
  assert.ok(t.text.includes('金の延べがあと3個(手持ち0個)'), t.text);
  assert.ok(t.text.includes('琥珀油があと3個(手持ち0個)'), t.text);
  assert.equal(t.text.includes('磨き硝子'), false, '作り終えた品の分は案内から外れる');
  assert.ok(unseenDetail(s, 'suncharm').includes('看板の3品の連鎖'));
});

test('在庫が足りていれば不足の文言は出ない', () => {
  const s = fresh();
  stock(s, 'goldingot', 900, 6); stock(s, 'lens', 900, 3); stock(s, 'amberoil', 900, 3);
  const t = chainGuideHint(s, 'suncharm');
  assert.ok(t.text.includes('金の延べがあと4個(手持ち6個)'), t.text);
  assert.equal(t.text.includes('足りない分は'), false, '足りていれば不足の文言は出ない');
  assert.equal(t.short, false);
});

test('作り終えた品の詳細にも、まだの品の案内が出る', () => {
  const s = fresh();
  s.made.suncharm = 300; s.seen.suncharm = true;
  const html = detail(s, 'suncharm');
  assert.ok(html.includes('琥珀の耳飾り'), '作った品の名前は出る');
  assert.ok(html.includes('看板の3品の連鎖'), '作った品の詳細にもまだの品の案内が出る');
  assert.ok(html.includes('金の延べがあと6個(手持ち0個)'), 'ほかの2品分の中間素材が出る');
  assert.equal(html.includes('陽炎の杖'), false, 'レシピを知らない品の名前は出ない');
  learn(s, 'sunstaff', 'sunmirror');
  assert.ok(detail(s, 'suncharm').includes('まだの看板「陽炎の杖」「陽鏡」には、'), 'レシピを覚えたら名前が出る');
});

test('図鑑の一覧から未入手の看板の品を選ぶと、詳細に案内が出る', () => {
  const s = fresh();
  const html = codexView(s, { cat: 'unseen', q: '', pick: 'suncharm' }).html;
  assert.ok(html.includes('???'), '未入手の品は ???');
  assert.ok(html.includes('看板の3品の連鎖'), '図鑑の詳細に案内が出る');
  assert.ok(html.includes('金の延べがあと6個(手持ち0個)'));
  assert.equal(html.includes('陽炎の杖'), false, '一覧の詳細でも名前は出ない');
});

console.log(`test63_codex: ${n}件OK`);
