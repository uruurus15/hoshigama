// バッチ36: 図鑑のさらなる拡充(未入手の品のヒントと分類ごとの数)。
// - まだ見ていない品は「???」で並び、章の目安だけのヒントが出る(行った地方は詳しく、まだの地方は章の目安だけ)
// - 絞り込みのチップに分類ごとの数(見た品/分母)が出る。分母 cAll はバッチ51で 785 → 788 品(周回限定レシピ3種の追加)
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { hints, hintChapter, codexView } from '../src/codex.js';
import { MATERIALS, RECIPES, ENEMIES } from '../src/data.js';
import { AREAS } from '../src/world.js';

// Node には document がないため、iconURL 用に canvas の代わりを置く(絵の中身は見ない)
const fakeCtx = new Proxy({}, { get: () => (...args) => fakeCtx, set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx, toDataURL: () => 'data:,' }) };

let n = 0;
const test = (name, fn) => { fn(); n++; };
const fresh = () => G.newGame();
const allVisited = () => { const s = G.newGame(); s.visited = Object.fromEntries(Object.keys(AREAS).map(a => [a, true])); return s; };

test('未入手の採取素材は、行っていない地方では章の目安だけが出る', () => {
  const s = fresh(); // visited は atelier だけ
  const hs = hints(s, 'moondew'); // 月の露(第2章の地方で採れる)
  const gather = hs.find(x => x.kind === '採取');
  assert.ok(gather, '採取の行がある');
  assert.ok(gather.how.includes('第2章ごろの地方で採れる'), `章の目安が出る: ${gather.how}`);
  assert.equal(hs.some(x => x.where.includes('露の森')), false, '地図の名前は出ない');
  assert.equal(hs.some(x => x.who), false, '敵の名前は出ない');
});

test('めぐりの素材は天候条件と2周目以降も章の目安と一緒に出る', () => {
  const s = fresh();
  const rain = hints(s, 'y1_0').find(x => x.kind === '採取');
  assert.ok(rain.how.includes('第2章ごろ'), `章の目安: ${rain.how}`);
  assert.ok(rain.how.includes('雨のときだけ'), `雨の条件: ${rain.how}`);
  assert.ok(rain.how.includes('(2周目以降)'), `2周目以降: ${rain.how}`);
  assert.equal(hintChapter(s, 'y1_0'), 2);
  assert.ok(hints(s, 'y4_0').find(x => x.kind === '採取').how.includes('霧のときだけ'));
  assert.ok(hints(s, 'y5_0').find(x => x.kind === '採取').how.includes('星降りのときだけ'));
  assert.equal(hintChapter(s, 'y4_0'), 5);
  assert.equal(hintChapter(s, 'y5_0'), 6);
});

test('行った地方の品は地図の名前まで詳しく出る', () => {
  const s = allVisited();
  const hs = hints(s, 'dew'); // 丘の清水
  assert.ok(hs.some(x => x.where.includes('風見の丘 ・ 風見の丘 ふもと')), '地図の名前が出る');
  assert.equal(hs.some(x => x.how.includes('章ごろ')), false, '行った地方には章の目安の行はない');
  assert.ok(hs.some(x => x.who === 'つゆぷよ'), '会った敵の名前が出る');
});

test('敵の専用素材は、まだ行っていない地方では敵の名前が出ず章の目安だけ', () => {
  const s = fresh();
  const hs = hints(s, 's0_4'); // 星呑み狼の専用素材
  assert.equal(hs.length, 1, '専用の落とし物の行だけ');
  assert.equal(hs[0].who, undefined, '敵の名前は出ない');
  assert.ok(hs[0].how.includes('第2章ごろの地方の敵が落とすことがある'), `章の目安だけ: ${hs[0].how}`);
  assert.equal(hintChapter(s, 's0_4'), 2);
  // その地方に行けば、敵の名前と地図の名前が出る
  s.visited = { ...s.visited, s0m1: true };
  const met = hints(s, 's0_4')[0];
  assert.equal(met.who, '星呑み狼');
  assert.ok(met.where.includes('流れ星の丘'), `地図の名前が出る: ${met.where}`);
  assert.equal(met.how, '倒すと必ず');
});

test('ふつうの落とし物も、まだ会っていない敵は章の目安だけ', () => {
  const s = fresh();
  const hs = hints(s, 'puyojelly'); // つゆぷよが落とす
  const drop = hs.find(x => x.kind === '落とし物');
  assert.ok(drop, '落とし物の行がある');
  assert.equal(drop.who, undefined, '敵の名前は出ない');
  assert.ok(drop.how.includes('章ごろの地方の敵が落とす'), `章の目安: ${drop.how}`);
  assert.equal(hs.some(x => x.who === 'つゆぷよ'), false);
});

test('レシピのヒントは、ひらめきの品を見ていれば名前、まだなら章の目安', () => {
  const s = fresh();
  const seenSpark = Object.entries(RECIPES).find(([, r]) => r.spark && s.seen[r.spark]);
  assert.ok(seenSpark, 'ひらめきの品を見ているレシピがある');
  const hs1 = hints(s, seenSpark[0]);
  assert.equal(hs1.length, 1);
  assert.ok(hs1[0].how.includes(`「${MATERIALS[seenSpark[1].spark]?.name || RECIPES[seenSpark[1].spark]?.name}」を手に入れるとひらめく`), `ひらめきの品の名前が出る: ${hs1[0].how}`);
  const unseenSpark = Object.entries(RECIPES).find(([, r]) => r.spark && !s.seen[r.spark]);
  assert.ok(unseenSpark, 'ひらめきの品をまだ見ていないレシピがある');
  const hs2 = hints(s, unseenSpark[0]);
  assert.ok(hs2[0].how.includes(`第${unseenSpark[1].tier + 1}章ごろにひらめく品`), `章の目安: ${hs2[0].how}`);
  assert.equal(hs2[0].how.includes('を手に入れるとひらめく'), false, 'ひらめきの品の名前は出ない');
  // 周回限定のレシピは2周目以降も出る
  assert.ok(hints(s, 'cyc_brick')[0].how.includes('（2周目以降）'));
});

test('全品にヒントがある', () => {
  for (const s of [fresh(), allVisited()]) {
    for (const id of Object.keys(MATERIALS)) assert.ok(hints(s, id).length >= 1, `素材 ${id} にヒントがない`);
    for (const id of Object.keys(RECIPES)) assert.ok(hints(s, id).length >= 1, `レシピ ${id} にヒントがない`);
  }
});

test('未入手の一覧は ??? で並び、章の早い順で、名前が出ない', () => {
  const s = fresh();
  const seenCount = Object.keys(s.seen).length;
  const view = { cat: 'unseen', q: '' };
  const list = codexView(s, view).list();
  const cards = list.match(/data-act="book"/g) || [];
  assert.equal(cards.length, 796 - seenCount, `未入手の品の数: ${cards.length}`);
  assert.ok(list.includes('???'), '名前は ???');
  assert.equal(list.includes('月の露'), false, '未入手の品の名前は出ない');
  assert.equal(list.includes('巡りの花火'), false, '周回の品の名前も出ない');
  assert.equal(list.includes('こだちの枝'), false, '見た品は未入手の一覧に出ない');
  const chapters = [...list.matchAll(/第(\d+)章ごろ/g)].map(m => +m[1]);
  assert.equal(chapters.length, cards.length, '1枚に1つ章の目安がある');
  assert.ok(chapters.every((c, i) => i === 0 || c >= chapters[i - 1]), `章の早い順に並ぶ: ${chapters.slice(0, 12)}...`);
});

test('未入手の一覧はヒントの言葉でも探せる', () => {
  const s = fresh();
  const rain = codexView(s, { cat: 'unseen', q: '雨のときだけ' }).list();
  assert.ok(rain.includes('???'), '雨の条件の品が見つかる');
  assert.ok(rain.includes('第2章ごろ'), 'めぐりの露が見つかる');
  assert.ok(!rain.includes('月の露'), '名前では引けない');
  const none = codexView(s, { cat: 'unseen', q: '存在しない言葉xyz' }).list();
  assert.ok(none.includes('見つからない'), '一致なしの文言が出る');
});

test('分類ごとの数がチップに出て、分母は変わらない', () => {
  const s = fresh();
  const seenMats = Object.keys(MATERIALS).filter(id => s.seen[id]).length;
  const seenMade = Object.keys(RECIPES).filter(id => s.seen[id]).length;
  const html = codexView(s, { cat: 'all', q: '' }).html;
  assert.ok(html.includes(`素材 ${seenMats}/258`), '素材の数が分母付きで出る');
  assert.ok(html.includes(`作った品 ${seenMade}/538`), '作った品の数が分母付きで出る');
  assert.ok(html.includes(`まだ見ていない品 ${796 - seenMats - seenMade}`), '未入手の数が分かる');
  assert.ok(html.includes(`すべて ${seenMats + seenMade}/796`), 'すべての数が分母付きで出る');
  const rareTotal = Object.values(MATERIALS).filter(m => m.source === 'rare').length;
  const seenRare = Object.keys(MATERIALS).filter(id => s.seen[id] && MATERIALS[id].source === 'rare').length;
  assert.ok(html.includes(`敵の専用品 ${seenRare}/${rareTotal}`), '敵の専用品の数が分母付きで出る');
  assert.equal(G.codexTotal(), 796, '図鑑の分母はバッチ62で隠し素材4種が増えた仕様変更への追従(792 → 796)');
});

test('未入手の品を選ぶと詳細にヒントだけが出て、見た品は従来どおり', () => {
  const s = fresh();
  const unseenHtml = codexView(s, { cat: 'unseen', q: '', pick: 'moondew' }).html;
  assert.ok(unseenHtml.includes('???'), '名前は ???');
  assert.ok(unseenHtml.includes('第2章ごろ'), '章の目安が出る');
  assert.equal(unseenHtml.includes('月の露'), false, '名前は出ない');
  const seenId = Object.keys(s.seen)[0];
  const seenHtml = codexView(s, { cat: 'all', q: '', pick: seenId }).html;
  assert.ok(seenHtml.includes('手に入る所'), '見た品は従来の詳細が出る');
  const noneHtml = codexView(s, { cat: 'all', q: '', pick: null }).html;
  assert.ok(noneHtml.includes('品を選ぶと'), '何も選んでいなければ案内が出る');
});

console.log(n + ' tests OK');
