// tests/test61_hidden.mjs — 19回目3つ目: 寄り道の地図の「隠し採取ポイント」をさらに2か所追加
// - 化石の谷の奥の地図(s2m1)の岩に「雨洗いの化石」(雨の日・第3章以降)
// - 湯けむりの隠れ里の奥の地図(s5m1)の水場に「秘湯の雫」(天気不問・第5章以降・「崖のぼりの靴」を持っているとき)
// - 条件は決定的に判定する(hiddenOpen)。条件がそろった日は、めぐり素材と同じ12%の確率で出る
// - 隠し素材は店に並ばず、宝箱からも出ず、調合の環の候補にも入らない
// - 図鑑の分母は 790 → 792(素材2種の追加による仕様変更への追従)
// - バッチ62でさらに4種増え、隠し素材は8種・図鑑の分母は 792 → 818 になった(仕様変更への追従。新4種は test62 で見る)
// node tests/test61_hidden.mjs で直接実行できる。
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

test('隠し素材は8種で、新2種の名前・分類・章・条件が既存と重ならない(新4種は test62 で見る)', () => {
  assert.equal(HIDDEN.length, 8);
  const want = {
    h2_0: { name: '雨洗いの化石', tier: 3, node: 'rock', weather: 'rain', chapter: 2, tool: null, cats: ['stone', 'gem'] },
    h5_0: { name: '秘湯の雫', tier: 6, node: 'water', weather: null, chapter: 4, tool: 'boots_key', cats: ['water', 'medic'] },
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
  // 既存4か所(h0_0・h2_0・h5_0・h7_0)とも、寄り道・天気・章・道具の組み合わせが重ならない
  // (採取点は4種しかないので、8か所では重なる。寄り道・天気・章・道具の組み合わせの重なりは test62 で見る)
  assert.equal(new Set(HIDDEN.map(d => d.side)).size, 8, '寄り道が重なっている');
  assert.equal(new Set(HIDDEN.map(d => `${d.weather ?? '-'}/${d.chapter}/${d.tool ?? '-'}`)).size, 8, '条件の組み合わせが重なっている');
  const names = [...Object.values(MATERIALS).map(m => m.name), ...Object.values(RECIPES).map(r => r.name)];
  assert.equal(new Set(names).size, names.length, '素材・作った品の名前が重なっている');
});

test('新しい隠し採取ポイントは寄り道の奥の地図(m1)の決まった採取点にだけある', () => {
  assert.deepEqual(AREAS.s2m1.nodes.rock.hidden, ['h2_0']);
  assert.deepEqual(AREAS.s5m1.nodes.water.hidden, ['h5_0']);
  // 手前の地図(m0)にはない
  assert.equal(AREAS.s2m0.nodes.rock.hidden, undefined);
  assert.equal(AREAS.s5m0.nodes.water.hidden, undefined);
  // 隠し素材は、その採取点の普通の表・道具の表には入っていない(隠しでだけ出る)
  for (const [aid, type, toolKey, id] of [['s2m1', 'rock', 'axe', 'h2_0'], ['s5m1', 'water', 'net', 'h5_0']]) {
    const t = AREAS[aid].nodes[type];
    assert.ok(!t.none.includes(id), aid + ' の道具なしの表に隠し素材が入っている');
    assert.ok(!t[toolKey].includes(id), aid + ' の道具の表に隠し素材が入っている');
    assert.ok(!t.cycle.includes(id), aid + ' の周回の表に隠し素材が入っている');
  }
});

test('hiddenOpen は天気・章・探索道具の所持を決定的に判定する', () => {
  const s = G.newGame();
  // 雨洗いの化石: 雨の日・第3章以降
  s.weather = 'rain'; s.chapter = 2;
  assert.equal(G.hiddenOpen(s, 'h2_0'), true);
  s.weather = 'sun'; assert.equal(G.hiddenOpen(s, 'h2_0'), false, '晴れの日は開かない');
  s.weather = 'fog'; assert.equal(G.hiddenOpen(s, 'h2_0'), false, '霧の日は開かない');
  s.weather = 'stars'; assert.equal(G.hiddenOpen(s, 'h2_0'), false, '星降りの日は開かない');
  s.weather = 'rain'; s.chapter = 1; assert.equal(G.hiddenOpen(s, 'h2_0'), false, '第2章では開かない');
  // 秘湯の雫: 天気不問・第5章以降・崖のぼりの靴を持っているとき
  s.chapter = 4; s.inv = [];
  for (const w of ['sun', 'rain', 'fog', 'stars']) {
    s.weather = w;
    assert.equal(G.hiddenOpen(s, 'h5_0'), false, w + 'でも靴がないと開かない');
  }
  s.inv.push({ uid: s.uid++, id: 'boots_key', q: 100, traits: [] });
  for (const w of ['sun', 'rain', 'fog', 'stars']) {
    s.weather = w;
    assert.equal(G.hiddenOpen(s, 'h5_0'), true, w + 'の日は靴があれば開く');
  }
  s.chapter = 3; assert.equal(G.hiddenOpen(s, 'h5_0'), false, '第4章では開かない');
});

test('条件がそろうと隠し素材が採れ、そろわないと採れない', () => {
  const s = G.newGame();
  s.weather = 'rain'; s.chapter = 2;
  const got = G.gather(s, 's2m1', 'rock', false, () => 0.05);
  assert.ok(got.some(x => x.id === 'h2_0'), '雨の日に雨洗いの化石が採れる');
  // 品質は地図の上限を超えない(新規ゲームは品質の上限100で頭打ちになるので、下限は見ない)
  assert.ok(got.every(x => x.q >= 1 && x.q <= AREAS.s2m1.q[1]), '品質がその地図の範囲内');
  // 秘湯の雫: 靴を持っているときだけ(天気はどれでもよい)
  const s2 = G.newGame();
  s2.weather = 'sun'; s2.chapter = 4;
  s2.inv.push({ uid: s2.uid++, id: 'boots_key', q: 100, traits: [] });
  assert.ok(G.gather(s2, 's5m1', 'water', false, () => 0.05).some(x => x.id === 'h5_0'), '晴れの日に秘湯の雫が採れる');
  // 条件がそろわない日は、100回採っても出ない
  for (const [weather, chapter, area, type, id, boots] of [
    ['sun', 2, 's2m1', 'rock', 'h2_0', false], ['fog', 2, 's2m1', 'rock', 'h2_0', false],
    ['rain', 1, 's2m1', 'rock', 'h2_0', false], ['sun', 4, 's5m1', 'water', 'h5_0', false],
    ['rain', 4, 's5m1', 'water', 'h5_0', false], ['sun', 3, 's5m1', 'water', 'h5_0', true],
  ]) {
    const t = G.newGame();
    t.weather = weather; t.chapter = chapter;
    if (boots) t.inv.push({ uid: t.uid++, id: 'boots_key', q: 100, traits: [] });
    for (let i = 0; i < 100; i++) assert.ok(G.gather(t, area, type, false, seq(i)).every(x => x.id !== id), `${weather}・第${chapter + 1}章に ${id} が出た`);
  }
});

test('条件がそろわない日の採取の出目・バランスは変わらない', () => {
  const s = G.newGame();
  s.weather = 'sun'; s.chapter = 2;
  // 採れる数は2(道具なし・天候ボーナスなし)、中身はその地図の普通の表だけ
  for (let i = 0; i < 50; i++) {
    const got = G.gather(s, 's2m1', 'rock', false, seq(i));
    assert.equal(got.length, 2, '採れる数が変わっている');
    assert.ok(got.every(x => AREAS.s2m1.nodes.rock.none.includes(x.id)), '普通の表にない品が出た');
    // 品質は地図の上限を超えない(新規ゲームは品質の上限100で頭打ちになるので、下限は見ない)
    assert.ok(got.every(x => x.q >= 1 && x.q <= AREAS.s2m1.q[1]), '品質の範囲が変わっている');
  }
});

test('隠し素材は店に並ばず、宝箱からも出ず、調合の環の候補にも入らない', () => {
  for (let ch = 0; ch <= 8; ch++) for (const ngp of [0, 1]) {
    const s = G.newGame();
    s.chapter = ch; s.ngp = ngp;
    assert.ok(!G.shopStock(s).some(x => x.id === 'h2_0' || x.id === 'h5_0'), `第${ch + 1}章・${ngp + 1}周目に店に隠し素材が並んでいる`);
  }
  const s = G.newGame();
  s.chapter = 8; s.ngp = 1;
  for (let i = 0; i < 50; i++) {
    const out = G.openChest(s, 'test61-' + i, 's2m1', seq(i));
    assert.ok(out && out.every(x => x.id !== 'h2_0'), '宝箱から雨洗いの化石が出た');
    const out2 = G.openChest(s, 'test61b-' + i, 's5m1', seq(i));
    assert.ok(out2 && out2.every(x => x.id !== 'h5_0'), '宝箱から秘湯の雫が出た');
  }
  for (const r of Object.values(RECIPES)) for (const g of r.rings) {
    assert.ok(g.need !== 'h2_0' && g.need !== 'h5_0', `${r.name} の環に隠し素材が要る`);
  }
});

test('隠し素材を足しても、同じ章のほかの素材の特性の並びがずれていない', () => {
  for (const id of ['h2_0', 'h5_0']) {
    const cands = G.traitCands(id);
    assert.equal(cands.length, 4);
    assert.ok(cands.every(t => TRAITS[t]), '特性の id でないものがある');
    assert.equal(new Set(cands).size, 4, '特性が重なっている');
  }
  // 既存の素材の特性は、隠し素材を数えない番号で決まる(第4章と第7章の素材で確認)
  for (const [tier, id] of [[3, 'bluiron'], [6, 'snowdew']]) {
    const base = Object.keys(MATERIALS).filter(k => MATERIALS[k].tier === tier && MATERIALS[k].source !== 'cycle' && MATERIALS[k].source !== 'hidden');
    const i = base.indexOf(id);
    assert.ok(i >= 0, id + ' が第' + (tier + 1) + '章の素材にない');
    assert.deepEqual(G.traitCands(id), [0, 1, 2, 3].map(j => TRAIT_POOLS[tier][(i * 4 + j) % TRAIT_POOLS[tier].length]), id + ' の特性がずれている');
  }
});

test('図鑑に隠し採取ポイントの条件が出る', () => {
  const s = G.newGame();
  s.visited = { s2m1: true, s5m1: true };
  const src2 = sources(s, 'h2_0');
  assert.ok(src2.length >= 1, '雨洗いの化石の入手先がない');
  assert.ok(src2.some(x => x.how.includes('隠し') && x.how.includes('雨')), '雨洗いの化石の条件が出ない: ' + JSON.stringify(src2));
  assert.ok(src2.some(x => x.how.includes('第3章以降')), '雨洗いの化石の章の条件が出ない');
  const src5 = sources(s, 'h5_0');
  assert.ok(src5.some(x => x.how.includes('隠し') && x.how.includes('崖のぼりの靴')), '秘湯の雫の条件が出ない: ' + JSON.stringify(src5));
  assert.ok(src5.some(x => x.how.includes('第5章以降')), '秘湯の雫の章の条件が出ない');
  assert.ok(hints(s, 'h2_0').length >= 1 && hints(s, 'h5_0').length >= 1, 'ヒントがない');
  assert.ok(hints(G.newGame(), 'h2_0').some(x => x.how.includes('隠し')), 'まだ行っていない所のヒントに隠しの注記がない');
});

test('図鑑の分母は素材4種の分だけ増える(792 → 796、バッチ62の仕様変更への追従)。秘境の追加で件数が増えた)', () => {
  assert.equal(Object.keys(MATERIALS).length, 267);
  assert.equal(G.codexTotal(), 818);
});

console.log(`test61_hidden: ${n} tests passed`);
