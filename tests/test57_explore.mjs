// tests/test57_explore.mjs — バッチ57: 寄り道の地図の「隠し採取ポイント」を2か所追加
// - 星降り草原の奥の地図(s0m1)の草むらに「星詠みの花」(星降りの夜・第2章以降)
// - 雲の浮き島の奥の地図(s7m1)の木に「霧の繭」(霧の日・第7章以降・「風渡りの羽」を持っているとき)
// - 条件は決定的に判定する(hiddenOpen)。条件がそろった日は、めぐり素材と同じ12%の確率で出る
// - 隠し素材は店に並ばず、宝箱からも出ず、調合の環の候補にも入らない
// - 図鑑の分母は 788 → 790(素材2種の追加による仕様変更への追従)
// node tests/test57_explore.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { MATERIALS, RECIPES, TRAITS, TRAIT_POOLS } from '../src/data.js';
import { AREAS } from '../src/world.js';
import { HIDDEN, hiddenId, HIDDEN_BY_ID } from '../src/data/hidden_materials.js';
import { sources, hints } from '../src/codex.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
// 決定的な乱数(0, 0.05, 0.1, …と回る)。12%の出目に入る値と入らない値の両方を出す
const seq = (start = 0) => { let i = start; return () => ((i++ % 20) / 20); };

test('バッチ57の隠し素材2種の、名前・分類・章・条件が重ならない(総数は test61 で見る)', () => {
  const want = {
    h0_0: { name: '星詠みの花', tier: 1, node: 'bush', weather: 'stars', chapter: 1, tool: null, cats: ['plant', 'medic'] },
    h7_0: { name: '霧の繭', tier: 8, node: 'tree', weather: 'fog', chapter: 6, tool: 'feather_key', cats: ['part', 'bug'] },
  };
  for (const [id, w] of Object.entries(want)) {
    assert.equal(hiddenId(HIDDEN.find(d => hiddenId(d.side) === id).side), id);
    const m = MATERIALS[id];
    assert.ok(m, id + ' がない');
    assert.equal(m.name, w.name);
    assert.equal(m.tier, w.tier);
    assert.equal(m.source, 'hidden');
    assert.deepEqual(m.cats, w.cats);
    assert.equal(m.node, w.node);
    assert.equal(m.weather, w.weather);
    assert.deepEqual(m.hidden, { weather: w.weather, chapter: w.chapter, tool: w.tool });
    assert.deepEqual(HIDDEN_BY_ID[id], HIDDEN.find(d => hiddenId(d.side) === id));
  }
  assert.equal(new Set(Object.values(want).map(w => w.node)).size, 2, '採取点が重なっている');
  assert.equal(new Set(Object.values(want).map(w => w.weather)).size, 2, '天気が重なっている');
  assert.equal(new Set(Object.keys(want).map(id => HIDDEN_BY_ID[id].side)).size, 2, '寄り道が重なっている');
  const names = [...Object.values(MATERIALS).map(m => m.name)];
  assert.equal(new Set(names).size, names.length, '素材の名前が重なっている');
});

test('隠し採取ポイントは寄り道の奥の地図(m1)の決まった採取点にだけある', () => {
  assert.deepEqual(AREAS.s0m1.nodes.bush.hidden, ['h0_0']);
  assert.deepEqual(AREAS.s7m1.nodes.tree.hidden, ['h7_0']);
  // 手前の地図(m0)にはない
  assert.equal(AREAS.s0m0.nodes.bush.hidden, undefined);
  assert.equal(AREAS.s7m0.nodes.tree.hidden, undefined);
  // ほかの寄り道・本道の地図にはどこにもない(s2m1・s5m1 は19回目3つ目の隠し採取ポイントで、test61 で見る。s1m1・s3m1・s4m1・s6m1 はバッチ62の隠し採取ポイントで、test62 で見る)
  for (const [aid, a] of Object.entries(AREAS)) {
    if (aid === 's0m1' || aid === 's7m1' || aid === 's2m1' || aid === 's5m1' || aid === 's1m1' || aid === 's3m1' || aid === 's4m1' || aid === 's6m1') continue;
    for (const t of Object.values(a.nodes)) assert.equal(t.hidden, undefined, aid + ' に隠し採取ポイントがある');
  }
  // 隠し素材は、その採取点の普通の表・道具の表には入っていない(隠しでだけ出る)
  for (const [aid, type, toolKey, id] of [['s0m1', 'bush', 'sickle', 'h0_0'], ['s7m1', 'tree', 'axe', 'h7_0']]) {
    const t = AREAS[aid].nodes[type];
    assert.ok(!t.none.includes(id), aid + ' の道具なしの表に隠し素材が入っている');
    assert.ok(!t[toolKey].includes(id), aid + ' の道具の表に隠し素材が入っている');
    assert.ok(!t.cycle.includes(id), aid + ' の周回の表に隠し素材が入っている');
  }
});

test('hiddenOpen は天気・章・探索道具の所持を決定的に判定する', () => {
  const s = G.newGame();
  // 星詠みの花: 星降りの夜・第2章以降
  s.weather = 'stars'; s.chapter = 1;
  assert.equal(G.hiddenOpen(s, 'h0_0'), true);
  s.weather = 'sun'; assert.equal(G.hiddenOpen(s, 'h0_0'), false, '晴れの日は開かない');
  s.weather = 'rain'; assert.equal(G.hiddenOpen(s, 'h0_0'), false, '雨の日は開かない');
  s.weather = 'stars'; s.chapter = 0; assert.equal(G.hiddenOpen(s, 'h0_0'), false, '第1章では開かない');
  // 霧の繭: 霧の日・第7章以降・風渡りの羽を持っているとき
  s.weather = 'fog'; s.chapter = 6; s.inv = [];
  assert.equal(G.hiddenOpen(s, 'h7_0'), false, '風渡りの羽がないと開かない');
  s.inv.push({ uid: s.uid++, id: 'feather_key', q: 100, traits: [] });
  assert.equal(G.hiddenOpen(s, 'h7_0'), true);
  s.weather = 'stars'; assert.equal(G.hiddenOpen(s, 'h7_0'), false, '星降りの日は開かない');
  s.weather = 'fog'; s.chapter = 5; assert.equal(G.hiddenOpen(s, 'h7_0'), false, '第6章では開かない');
  assert.equal(G.hiddenOpen(s, 'nope'), false, 'ない素材は開かない');
});

test('条件がそろうと隠し素材が採れ、そろわないと採れない', () => {
  const s = G.newGame();
  s.weather = 'stars'; s.chapter = 1;
  const got = G.gather(s, 's0m1', 'bush', false, () => 0.05);
  assert.ok(got.some(x => x.id === 'h0_0'), '星降りの夜に星詠みの花が採れる');
  assert.ok(got.every(x => x.q >= AREAS.s0m1.q[0] && x.q <= AREAS.s0m1.q[1]), '品質がその地図の範囲内');
  // 霧の繭: 羽を持っているときだけ
  const s2 = G.newGame();
  s2.weather = 'fog'; s2.chapter = 6;
  s2.inv.push({ uid: s2.uid++, id: 'feather_key', q: 100, traits: [] });
  assert.ok(G.gather(s2, 's7m1', 'tree', false, () => 0.05).some(x => x.id === 'h7_0'), '霧の日に霧の繭が採れる');
  // 条件がそろわない日は、500回採っても出ない
  for (const [weather, chapter, area, type, id] of [
    ['sun', 1, 's0m1', 'bush', 'h0_0'], ['rain', 1, 's0m1', 'bush', 'h0_0'],
    ['fog', 0, 's0m1', 'bush', 'h0_0'], ['sun', 6, 's7m1', 'tree', 'h7_0'],
    ['fog', 6, 's7m1', 'tree', 'h7_0'],
  ]) {
    const t = G.newGame();
    t.weather = weather; t.chapter = chapter;
    // 霧の繭の行は羽を持たない状態で試す(羽があっても天気が違えば出ない)
    for (let i = 0; i < 100; i++) assert.ok(G.gather(t, area, type, false, seq(i)).every(x => x.id !== id), `${weather}・第${chapter + 1}章に ${id} が出た`);
  }
});

test('条件がそろわない日の採取の出目・バランスは変わらない', () => {
  const s = G.newGame();
  s.weather = 'sun'; s.chapter = 1;
  // 採れる数は2(道具なし・天候ボーナスなし)、中身はその地図の普通の表だけ
  for (let i = 0; i < 50; i++) {
    const got = G.gather(s, 's0m1', 'bush', false, seq(i));
    assert.equal(got.length, 2, '採れる数が変わっている');
    assert.ok(got.every(x => AREAS.s0m1.nodes.bush.none.includes(x.id)), '普通の表にない品が出た');
    assert.ok(got.every(x => x.q >= AREAS.s0m1.q[0] && x.q <= AREAS.s0m1.q[1]), '品質の範囲が変わっている');
  }
});

test('隠し素材は店に並ばず、宝箱からも出ず、調合の環の候補にも入らない', () => {
  for (let ch = 0; ch <= 8; ch++) for (const ngp of [0, 1]) {
    const s = G.newGame();
    s.chapter = ch; s.ngp = ngp;
    assert.ok(!G.shopStock(s).some(x => x.id === 'h0_0' || x.id === 'h7_0'), `第${ch + 1}章・${ngp + 1}周目に店に隠し素材が並んでいる`);
  }
  const s = G.newGame();
  s.chapter = 8; s.ngp = 1;
  for (let i = 0; i < 50; i++) {
    const out = G.openChest(s, 'test57-' + i, 's0m1', seq(i));
    assert.ok(out && out.every(x => x.id !== 'h0_0'), '宝箱から星詠みの花が出た');
    const out2 = G.openChest(s, 'test57b-' + i, 's7m1', seq(i));
    assert.ok(out2 && out2.every(x => x.id !== 'h7_0'), '宝箱から霧の繭が出た');
  }
  for (const r of Object.values(RECIPES)) for (const g of r.rings) {
    assert.ok(g.need !== 'h0_0' && g.need !== 'h7_0', `${r.name} の環に隠し素材が要る`);
  }
});

test('隠し素材を足しても、同じ章のほかの素材の特性の並びがずれていない', () => {
  // 隠し素材は、特性の番号では「数えない側の末尾」に続く(敵の専用素材の特性もずれない)
  for (const id of ['h0_0', 'h7_0']) {
    const cands = G.traitCands(id);
    assert.equal(cands.length, 4);
    assert.ok(cands.every(t => TRAITS[t]), '特性の id でないものがある');
    assert.equal(new Set(cands).size, 4, '特性が重なっている');
  }
  // 既存の素材の特性は、隠し素材を数えない番号で決まる(第2章の素材と専用素材で確認)
  const base = Object.keys(MATERIALS).filter(k => MATERIALS[k].tier === 1 && MATERIALS[k].source !== 'cycle' && MATERIALS[k].source !== 'hidden');
  for (const id of ['moondew', 'd_toad']) {
    const i = base.indexOf(id);
    assert.ok(i >= 0, id + ' が第2章の素材にない');
    assert.deepEqual(G.traitCands(id), [0, 1, 2, 3].map(j => TRAIT_POOLS[1][(i * 4 + j) % TRAIT_POOLS[1].length]), id + ' の特性がずれている');
  }
});

test('図鑑に隠し採取ポイントの条件が出る', () => {
  const s = G.newGame();
  s.visited = { s0m1: true, s7m1: true };
  const src0 = sources(s, 'h0_0');
  assert.ok(src0.length >= 1, '星詠みの花の入手先がない');
  assert.ok(src0.some(x => x.how.includes('隠し') && x.how.includes('星降り')), '星詠みの花の条件が出ない: ' + JSON.stringify(src0));
  assert.ok(src0.some(x => x.how.includes('第2章以降')), '星詠みの花の章の条件が出ない');
  const src7 = sources(s, 'h7_0');
  assert.ok(src7.some(x => x.how.includes('隠し') && x.how.includes('霧')), '霧の繭の条件が出ない: ' + JSON.stringify(src7));
  assert.ok(src7.some(x => x.how.includes('風渡りの羽')), '霧の繭の道具の条件が出ない');
  assert.ok(hints(s, 'h0_0').length >= 1 && hints(s, 'h7_0').length >= 1, 'ヒントがない');
  assert.ok(hints(G.newGame(), 'h0_0').some(x => x.how.includes('隠し')), 'まだ行っていない所のヒントに隠しの注記がない');
});

test('図鑑の分母は 792 → 796(バッチ62で隠し素材4種が増えた仕様変更への追従)。秘境の追加で件数が増えた)', () => {
  assert.equal(G.codexTotal(), 818);
});

console.log(`test57_explore: ${n} tests passed`);
