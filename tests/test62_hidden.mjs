// tests/test62_hidden.mjs — 20回目・担当2: 残りの寄り道に隠し採取ポイントを4か所追加
// - 朽ち船の入り江の奥の地図(s1m1)の水場に「潮だまりの銀魚」(晴れの日・第2章以降)
// - 蜃気楼の市跡の奥の地図(s3m1)の岩に「砂底の金塊」(晴れの日・第4章以降・「岩砕きの爆弾」を持っているとき)
// - 月影の竹林の奥の地図(s4m1)の木に「月見の竹の子」(星降りの夜・第5章以降)
// - 地底の大樹の奥の地図(s6m1)の水場に「樹根の氷柱」(霧の日・第7章以降・「凍てつき瓶」を持っているとき)
// - 条件は決定的に判定する(hiddenOpen)。条件がそろった日は、めぐり素材と同じ12%の確率で出る
// - 隠し素材は店に並ばず、宝箱からも出ず、調合の環の候補にも入らない
// - 図鑑の分母は 792 → 796(素材4種の追加による仕様変更への追従)
// node tests/test62_hidden.mjs で直接実行できる。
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

test('隠し素材は8種で、新4種の名前・分類・章・条件が既存と重ならない', () => {
  assert.equal(HIDDEN.length, 8);
  const want = {
    h1_0: { name: '潮だまりの銀魚', tier: 2, node: 'water', weather: 'sun', chapter: 1, tool: null, cats: ['water', 'fish'] },
    h3_0: { name: '砂底の金塊', tier: 4, node: 'rock', weather: 'sun', chapter: 3, tool: 'bomb_key', cats: ['stone', 'ore'] },
    h4_0: { name: '月見の竹の子', tier: 5, node: 'tree', weather: 'stars', chapter: 4, tool: null, cats: ['wood', 'nut'] },
    h6_0: { name: '樹根の氷柱', tier: 7, node: 'water', weather: 'fog', chapter: 6, tool: 'freeze_key', cats: ['water', 'gem'] },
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
  // 8か所とも、寄り道・天気・章・道具の組み合わせが重ならない(採取点は4種しかないので重なる)
  assert.equal(new Set(HIDDEN.map(d => d.side)).size, 8, '寄り道が重なっている');
  assert.equal(new Set(HIDDEN.map(d => `${d.weather ?? '-'}/${d.chapter}/${d.tool ?? '-'}`)).size, 8, '条件の組み合わせが重なっている');
  assert.equal(new Set(HIDDEN.map(d => `${d.side}/${d.node}/${d.weather ?? '-'}/${d.chapter}/${d.tool ?? '-'}`)).size, 8, '寄り道・採取点・天気・章・道具の組み合わせが重なっている');
  const names = [...Object.values(MATERIALS).map(m => m.name), ...Object.values(RECIPES).map(r => r.name)];
  assert.equal(new Set(names).size, names.length, '素材・作った品の名前が重なっている');
});

test('新しい隠し採取ポイントは寄り道の奥の地図(m1)の決まった採取点にだけある', () => {
  assert.deepEqual(AREAS.s1m1.nodes.water.hidden, ['h1_0']);
  assert.deepEqual(AREAS.s3m1.nodes.rock.hidden, ['h3_0']);
  assert.deepEqual(AREAS.s4m1.nodes.tree.hidden, ['h4_0']);
  assert.deepEqual(AREAS.s6m1.nodes.water.hidden, ['h6_0']);
  // 手前の地図(m0)にはない
  assert.equal(AREAS.s1m0.nodes.water.hidden, undefined);
  assert.equal(AREAS.s3m0.nodes.rock.hidden, undefined);
  assert.equal(AREAS.s4m0.nodes.tree.hidden, undefined);
  assert.equal(AREAS.s6m0.nodes.water.hidden, undefined);
  // 隠し素材は、その採取点の普通の表・道具の表には入っていない(隠しでだけ出る)
  for (const [aid, type, toolKey, id] of [['s1m1', 'water', 'net', 'h1_0'], ['s3m1', 'rock', 'axe', 'h3_0'], ['s4m1', 'tree', 'axe', 'h4_0'], ['s6m1', 'water', 'net', 'h6_0']]) {
    const t = AREAS[aid].nodes[type];
    assert.ok(!t.none.includes(id), aid + ' の道具なしの表に隠し素材が入っている');
    assert.ok(!t[toolKey].includes(id), aid + ' の道具の表に隠し素材が入っている');
    assert.ok(!t.cycle.includes(id), aid + ' の周回の表に隠し素材が入っている');
  }
});

test('hiddenOpen は天気・章・探索道具の所持を決定的に判定する', () => {
  const s = G.newGame();
  // 潮だまりの銀魚: 晴れの日・第2章以降
  s.weather = 'sun'; s.chapter = 1;
  assert.equal(G.hiddenOpen(s, 'h1_0'), true);
  s.weather = 'rain'; assert.equal(G.hiddenOpen(s, 'h1_0'), false, '雨の日は開かない');
  s.weather = 'fog'; assert.equal(G.hiddenOpen(s, 'h1_0'), false, '霧の日は開かない');
  s.weather = 'stars'; assert.equal(G.hiddenOpen(s, 'h1_0'), false, '星降りの日は開かない');
  s.weather = 'sun'; s.chapter = 0; assert.equal(G.hiddenOpen(s, 'h1_0'), false, '第1章では開かない');
  // 砂底の金塊: 晴れの日・第4章以降・岩砕きの爆弾を持っているとき
  s.chapter = 3; s.inv = [];
  for (const w of ['sun', 'rain', 'fog', 'stars']) {
    s.weather = w;
    assert.equal(G.hiddenOpen(s, 'h3_0'), false, w + 'でも爆弾がないと開かない');
  }
  s.inv.push({ uid: s.uid++, id: 'bomb_key', q: 100, traits: [] });
  s.weather = 'sun';
  assert.equal(G.hiddenOpen(s, 'h3_0'), true, '晴れの日は爆弾があれば開く');
  s.weather = 'rain'; assert.equal(G.hiddenOpen(s, 'h3_0'), false, '雨の日は開かない');
  s.weather = 'sun'; s.chapter = 2; assert.equal(G.hiddenOpen(s, 'h3_0'), false, '第3章では開かない');
  // 月見の竹の子: 星降りの夜・第5章以降
  s.weather = 'stars'; s.chapter = 4;
  assert.equal(G.hiddenOpen(s, 'h4_0'), true);
  s.weather = 'sun'; assert.equal(G.hiddenOpen(s, 'h4_0'), false, '晴れの日は開かない');
  s.weather = 'fog'; assert.equal(G.hiddenOpen(s, 'h4_0'), false, '霧の日は開かない');
  s.weather = 'stars'; s.chapter = 3; assert.equal(G.hiddenOpen(s, 'h4_0'), false, '第4章では開かない');
  // 樹根の氷柱: 霧の日・第7章以降・凍てつき瓶を持っているとき
  s.chapter = 6; s.inv = [];
  for (const w of ['sun', 'rain', 'fog', 'stars']) {
    s.weather = w;
    assert.equal(G.hiddenOpen(s, 'h6_0'), false, w + 'でも凍てつき瓶がないと開かない');
  }
  s.inv.push({ uid: s.uid++, id: 'freeze_key', q: 100, traits: [] });
  s.weather = 'fog';
  assert.equal(G.hiddenOpen(s, 'h6_0'), true, '霧の日は凍てつき瓶があれば開く');
  s.weather = 'stars'; assert.equal(G.hiddenOpen(s, 'h6_0'), false, '星降りの日は開かない');
  s.weather = 'fog'; s.chapter = 5; assert.equal(G.hiddenOpen(s, 'h6_0'), false, '第6章では開かない');
});

test('条件がそろうと隠し素材が採れ、そろわないと採れない', () => {
  const give = (s, tool) => { if (tool) s.inv.push({ uid: s.uid++, id: tool, q: 100, traits: [] }); };
  const s = G.newGame();
  s.weather = 'sun'; s.chapter = 1;
  const got = G.gather(s, 's1m1', 'water', false, () => 0.05);
  assert.ok(got.some(x => x.id === 'h1_0'), '晴れの日に潮だまりの銀魚が採れる');
  assert.ok(got.every(x => x.q >= 1 && x.q <= AREAS.s1m1.q[1]), '品質がその地図の範囲内');
  // 砂底の金塊: 爆弾を持っているときだけ
  const s3 = G.newGame();
  s3.weather = 'sun'; s3.chapter = 3; give(s3, 'bomb_key');
  assert.ok(G.gather(s3, 's3m1', 'rock', false, () => 0.05).some(x => x.id === 'h3_0'), '晴れの日に砂底の金塊が採れる');
  // 月見の竹の子: 星降りの夜
  const s4 = G.newGame();
  s4.weather = 'stars'; s4.chapter = 4;
  assert.ok(G.gather(s4, 's4m1', 'tree', false, () => 0.05).some(x => x.id === 'h4_0'), '星降りの夜に月見の竹の子が採れる');
  // 樹根の氷柱: 凍てつき瓶を持っているときだけ
  const s6 = G.newGame();
  s6.weather = 'fog'; s6.chapter = 6; give(s6, 'freeze_key');
  assert.ok(G.gather(s6, 's6m1', 'water', false, () => 0.05).some(x => x.id === 'h6_0'), '霧の日に樹根の氷柱が採れる');
  // 条件がそろわない日は、100回採っても出ない
  for (const [weather, chapter, area, type, id, tool] of [
    ['rain', 1, 's1m1', 'water', 'h1_0', null], ['sun', 0, 's1m1', 'water', 'h1_0', null],
    ['sun', 3, 's3m1', 'rock', 'h3_0', null], ['rain', 3, 's3m1', 'rock', 'h3_0', 'bomb_key'],
    ['sun', 2, 's3m1', 'rock', 'h3_0', 'bomb_key'],
    ['sun', 4, 's4m1', 'tree', 'h4_0', null], ['stars', 3, 's4m1', 'tree', 'h4_0', null],
    ['fog', 6, 's6m1', 'water', 'h6_0', null], ['sun', 6, 's6m1', 'water', 'h6_0', 'freeze_key'],
    ['fog', 5, 's6m1', 'water', 'h6_0', 'freeze_key'],
  ]) {
    const t = G.newGame();
    t.weather = weather; t.chapter = chapter; give(t, tool);
    for (let i = 0; i < 100; i++) assert.ok(G.gather(t, area, type, false, seq(i)).every(x => x.id !== id), `${weather}・第${chapter + 1}章に ${id} が出た`);
  }
});

test('条件がそろわない日の採取の出目・バランスは変わらない', () => {
  const s = G.newGame();
  s.weather = 'fog'; s.chapter = 1; // 潮だまりの銀魚は晴れの日だけ開くので、霧の日は閉じている
  // 採れる数は2(道具なし・天候ボーナスなし)、中身はその地図の普通の表だけ
  for (let i = 0; i < 50; i++) {
    const got = G.gather(s, 's1m1', 'water', false, seq(i));
    assert.equal(got.length, 2, '採れる数が変わっている');
    assert.ok(got.every(x => AREAS.s1m1.nodes.water.none.includes(x.id)), '普通の表にない品が出た');
    assert.ok(got.every(x => x.q >= 1 && x.q <= AREAS.s1m1.q[1]), '品質の範囲が変わっている');
  }
  // 岩の採取点でも同じ(砂底の金塊の条件がそろわない日)
  const s3 = G.newGame();
  s3.weather = 'sun'; s3.chapter = 3;
  for (let i = 0; i < 50; i++) {
    const got = G.gather(s3, 's3m1', 'rock', false, seq(i));
    assert.equal(got.length, 2, '採れる数が変わっている');
    assert.ok(got.every(x => AREAS.s3m1.nodes.rock.none.includes(x.id)), '普通の表にない品が出た');
  }
});

test('隠し素材は店に並ばず、宝箱からも出ず、調合の環の候補にも入らない', () => {
  for (let ch = 0; ch <= 8; ch++) for (const ngp of [0, 1]) {
    const s = G.newGame();
    s.chapter = ch; s.ngp = ngp;
    assert.ok(!G.shopStock(s).some(x => ['h1_0', 'h3_0', 'h4_0', 'h6_0'].includes(x.id)), `第${ch + 1}章・${ngp + 1}周目に店に隠し素材が並んでいる`);
  }
  const s = G.newGame();
  s.chapter = 8; s.ngp = 1;
  for (let i = 0; i < 50; i++) {
    for (const [aid, id, name] of [['s1m1', 'h1_0', '潮だまりの銀魚'], ['s3m1', 'h3_0', '砂底の金塊'], ['s4m1', 'h4_0', '月見の竹の子'], ['s6m1', 'h6_0', '樹根の氷柱']]) {
      const out = G.openChest(s, `test62-${aid}-${i}`, aid, seq(i));
      assert.ok(out && out.every(x => x.id !== id), `宝箱から${name}が出た`);
    }
  }
  for (const r of Object.values(RECIPES)) for (const g of r.rings) {
    assert.ok(!['h1_0', 'h3_0', 'h4_0', 'h6_0'].includes(g.need), `${r.name} の環に隠し素材が要る`);
  }
});

test('隠し素材を足しても、同じ章のほかの素材の特性の並びがずれていない', () => {
  for (const id of ['h1_0', 'h3_0', 'h4_0', 'h6_0']) {
    const cands = G.traitCands(id);
    assert.equal(cands.length, 4);
    assert.ok(cands.every(t => TRAITS[t]), '特性の id でないものがある');
    assert.equal(new Set(cands).size, 4, '特性が重なっている');
  }
  // 既存の素材の特性は、隠し素材を数えない番号で決まる(第3章と第6章の素材で確認)
  for (const [tier, id] of [[2, 'lakewater'], [5, 'glassbloom']]) {
    const base = Object.keys(MATERIALS).filter(k => MATERIALS[k].tier === tier && MATERIALS[k].source !== 'cycle' && MATERIALS[k].source !== 'hidden');
    const i = base.indexOf(id);
    assert.ok(i >= 0, id + ' が第' + (tier + 1) + '章の素材にない');
    assert.deepEqual(G.traitCands(id), [0, 1, 2, 3].map(j => TRAIT_POOLS[tier][(i * 4 + j) % TRAIT_POOLS[tier].length]), id + ' の特性がずれている');
  }
});

test('図鑑に隠し採取ポイントの条件が出る', () => {
  const s = G.newGame();
  s.visited = { s1m1: true, s3m1: true, s4m1: true, s6m1: true };
  const src1 = sources(s, 'h1_0');
  assert.ok(src1.length >= 1, '潮だまりの銀魚の入手先がない');
  assert.ok(src1.some(x => x.how.includes('隠し') && x.how.includes('晴れ')), '潮だまりの銀魚の条件が出ない: ' + JSON.stringify(src1));
  assert.ok(src1.some(x => x.how.includes('第2章以降')), '潮だまりの銀魚の章の条件が出ない');
  const src3 = sources(s, 'h3_0');
  assert.ok(src3.some(x => x.how.includes('隠し') && x.how.includes('岩砕きの爆弾')), '砂底の金塊の条件が出ない: ' + JSON.stringify(src3));
  assert.ok(src3.some(x => x.how.includes('第4章以降')), '砂底の金塊の章の条件が出ない');
  const src4 = sources(s, 'h4_0');
  assert.ok(src4.some(x => x.how.includes('隠し') && x.how.includes('星降り')), '月見の竹の子の条件が出ない: ' + JSON.stringify(src4));
  assert.ok(src4.some(x => x.how.includes('第5章以降')), '月見の竹の子の章の条件が出ない');
  const src6 = sources(s, 'h6_0');
  assert.ok(src6.some(x => x.how.includes('隠し') && x.how.includes('凍てつき瓶')), '樹根の氷柱の条件が出ない: ' + JSON.stringify(src6));
  assert.ok(src6.some(x => x.how.includes('第7章以降')), '樹根の氷柱の章の条件が出ない');
  for (const id of ['h1_0', 'h3_0', 'h4_0', 'h6_0']) assert.ok(hints(s, id).length >= 1, id + ' のヒントがない');
  assert.ok(hints(G.newGame(), 'h1_0').some(x => x.how.includes('隠し')), 'まだ行っていない所のヒントに隠しの注記がない');
});

test('図鑑の分母は素材4種の分だけ増える(792 → 818)', () => {
  assert.equal(Object.keys(MATERIALS).length, 267);
  assert.equal(G.codexTotal(), 818);
});

console.log(`test62_hidden: ${n} tests passed`);
