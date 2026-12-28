// tests/test70_requests.mjs — 新しい依頼主6人の連鎖(u1〜z6)
// 木材の分類(タケ)・繊維の分類(ツムギ)・石材と鉱石の分類(ガク)・
// 魔物の素材の分類(シズク)・湯治の品(ユラ)・地底の仕事に要る品(ネム)の6連鎖。
// 実測の結果、未使用かつ心得レシピありの品は31種で、そのうち第5章の看板3品
// (琥珀の耳飾り・陽炎の杖・陽鏡)と磨き硝子を除いた27種が使える品だった。
// 6連鎖×6件=36枠に対して使える品は27種しかないため、残りの9枠は既存の
// 連鎖の品の再利用で補った(薬草茶が mill と herb の2連鎖で使われている前例と
// 同じく、品の再利用は連鎖の切り口が別なら許されている)。再利用する9種は
// wreck・onsen・root の3連鎖に3種ずつ割り振り、どの品を再利用したかは
// 下のテストで品名まで固定している。
// 章・品質・報酬の並びは既存の連鎖の手本どおり。wood・fiber・fossil は
// forest・hunt・windmill と同じ章 [1,1,2,2,3,3]・品質 100→350・
// SP 80→320・ジェム 4→18。wreck は lake と同じ章 [2,2,3,3,4,4]・
// 品質 100→350・SP 100→350・ジェム 5→20。onsen は mine と同じ
// SP 120→380・ジェム 6→22で、章は [3,3,4,4,5,6]。root は forest・lake・
// mine の伸び(+20/+30、ジェム +1/+2)を第5章開始に延ばして
// SP 140→410・ジェム 7→24で、章は [4,4,5,5,6,6]。
// 3件目にお礼に月露2個・品質150。要求品はすべて心得レシピで、
// key / explore 種とひらめき品は使わない。第5章の看板3品も使わない。
// 開始章が第2〜5章のため、tests/test.mjs と tests/test36_requests.mjs の
// 受付中一覧の期待値に u1・v1・w1・x1・y1・z1 が加わる(仕様変更への追従で、
// 期待値を弱める変更ではない)。
// node tests/test70_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { SKILLS, START_RECIPES, CAPS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const chains = {
  wood: ['u1', 'u2', 'u3', 'u4', 'u5', 'u6'],
  fiber: ['v1', 'v2', 'v3', 'v4', 'v5', 'v6'],
  fossil: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6'],
  wreck: ['x1', 'x2', 'x3', 'x4', 'x5', 'x6'],
  onsen: ['y1', 'y2', 'y3', 'y4', 'y5', 'y6'],
  root: ['z1', 'z2', 'z3', 'z4', 'z5', 'z6'],
};
const chainOf = id => G.REQUESTS.filter(r => r.chain === id);
const EXPECT = {
  wood: { giver: 'タケ', items: ['pinwheel', 'staff1', 'bellcharm', 'glowstaff', 'hook', 'staff_water'], ch: [1, 1, 2, 2, 3, 3], q: [100, 150, 200, 250, 300, 350], n: [2, 1, 1, 1, 2, 1], sp: [80, 120, 160, 200, 260, 320], gem: [4, 6, 8, 11, 14, 18] },
  fiber: { giver: 'ツムギ', items: ['apron', 'net', 'sporebag', 'coat1', 'harpoon', 'raincoat'], ch: [1, 1, 2, 2, 3, 3], q: [100, 150, 200, 250, 300, 350], n: [1, 1, 2, 1, 1, 1], sp: [80, 120, 160, 200, 260, 320], gem: [4, 6, 8, 11, 14, 18] },
  fossil: { giver: 'ガク', items: ['axe', 'charm', 'sickle', 'staff1b', 'gearcharm', 'magnet'], ch: [1, 1, 2, 2, 3, 3], q: [100, 150, 200, 250, 300, 350], n: [1, 1, 1, 1, 1, 2], sp: [80, 120, 160, 200, 260, 320], gem: [4, 6, 8, 11, 14, 18] },
  wreck: { giver: 'シズク', items: ['leather', 'glue', 'feathercharm', 'leechjar', 'drybalm', 'sandblade'], ch: [2, 2, 3, 3, 4, 4], q: [100, 150, 200, 250, 300, 350], n: [2, 2, 1, 2, 2, 1], sp: [100, 140, 180, 230, 280, 350], gem: [5, 8, 10, 13, 16, 20] },
  onsen: { giver: 'ユラ', items: ['medicine', 'coat2', 'tonicbase', 'chili', 'elixir', 'warmstone'], ch: [3, 3, 4, 4, 5, 6], q: [100, 150, 200, 250, 300, 350], n: [2, 1, 2, 2, 1, 1], sp: [120, 160, 200, 260, 300, 380], gem: [6, 10, 12, 15, 18, 22] },
  root: { giver: 'ネム', items: ['core1', 'dunerobe', 'crystalrobe', 'mirrorblade', 'rainbowbrick', 'icecore'], ch: [4, 4, 5, 5, 6, 6], q: [100, 150, 200, 250, 300, 350], n: [2, 1, 1, 1, 2, 1], sp: [140, 180, 220, 280, 330, 410], gem: [7, 11, 13, 16, 19, 24] },
};

test('新しい6連鎖はどれも6件で、品・章・品質・数・報酬が手本どおり', () => {
  // 連鎖は detour の追加で33本になった(第6の特性連鎖の追加。仕様変更への追従)
  assert.equal(G.REQUEST_CHAINS.length, 33, '連鎖は33本のはず');
  for (const [cid, ids] of Object.entries(chains)) {
    const c = G.REQUEST_CHAINS.find(x => x.id === cid);
    assert.ok(c, '連鎖がない: ' + cid);
    assert.equal(c.giver, EXPECT[cid].giver, cid + ' の依頼主がちがう');
    const rs = chainOf(cid);
    assert.deepEqual(rs.map(r => r.id), ids, cid + ' の依頼の並びがちがう');
    assert.deepEqual(rs.map(r => r.item), EXPECT[cid].items, cid + ' の品がちがう');
    assert.deepEqual(rs.map(r => r.ch), EXPECT[cid].ch, cid + ' の章がちがう');
    assert.deepEqual(rs.map(r => r.q), EXPECT[cid].q, cid + ' の品質がちがう');
    assert.deepEqual(rs.map(r => r.n), EXPECT[cid].n, cid + ' の数がちがう');
    assert.deepEqual(rs.map(r => r.reward.sp), EXPECT[cid].sp, cid + ' の SP がちがう');
    assert.deepEqual(rs.map(r => r.reward.gem), EXPECT[cid].gem, cid + ' のジェムがちがう');
    for (const r of rs) {
      const rec = RECIPES[r.item];
      assert.ok(rec, r.id + ' の品がない');
      assert.ok(!['key', 'explore'].includes(rec.kind), r.id + ' は物語の品');
      assert.ok(!rec.spark, r.id + ' はひらめき品');
      assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
      assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
      assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
    }
    // 第5章の看板3品と磨き硝子を使っていない
    for (const id of ['suncharm', 'sunmirror', 'sunstaff', 'lens']) assert.ok(!rs.some(r => r.item === id), cid + ' が ' + id + ' を要求している');
    // 3件目にお礼に月露2個・品質150
    assert.deepEqual(rs[2].reward.give, [['moondew', 2, 150]], cid + ' の3件目のお礼がちがう');
    // 6件目にレシピの報酬はない(6件の連鎖の手本どおり)
    assert.ok(!rs[5].reward.recipe, cid + ' の6件目にレシピの報酬がある');
  }
});

test('未使用の27種は6連鎖で全部使われている', () => {
  const fresh = ['pinwheel', 'staff1', 'bellcharm', 'glowstaff', 'hook', 'staff_water',
    'apron', 'net', 'sporebag', 'coat1', 'harpoon', 'raincoat',
    'axe', 'charm', 'sickle', 'staff1b', 'gearcharm', 'magnet',
    'feathercharm', 'leechjar', 'sandblade',
    'coat2', 'chili', 'elixir', 'dunerobe', 'crystalrobe', 'mirrorblade'];
  assert.equal(fresh.length, 27, '実測した未使用の品は27種');
  const got = new Set(Object.values(chains).flatMap(ids => ids.map(id => G.requestById(id).item)));
  for (const id of fresh) assert.ok(got.has(id), '未使用の品 ' + id + ' がどの連鎖にもない');
  // 分類の切り口どおりの品になっている
  const catOf = id => G.marketCatOf(id);
  for (const id of EXPECT.wood.items) assert.equal(catOf(id), 'wood', id + ' は木材の分類ではない');
  for (const id of EXPECT.fiber.items) assert.equal(catOf(id), 'fiber', id + ' は繊維の分類ではない');
  for (const id of EXPECT.fossil.items) assert.ok(['stone', 'ore'].includes(catOf(id)), id + ' は石材・鉱石の分類ではない');
  for (const id of EXPECT.wreck.items) assert.equal(catOf(id), 'part', id + ' は魔物の素材の分類ではない');
});

test('wood・fiber・fossil の品は既存の連鎖と重ならず、wreck・onsen・root の再利用は文書化された9種だけ', () => {
  // appraise・master・lore・seeker・tempo・detour は後の連鎖で、品を特性の切り口で再利用しているため「既存」から除く(霊薬を ad1、鏡刃の杖を ad2 で再利用している)
  const old = new Set(G.REQUESTS.filter(r => !['wood', 'fiber', 'fossil', 'wreck', 'onsen', 'root', 'appraise', 'master', 'lore', 'seeker', 'tempo', 'detour'].includes(r.chain)).map(r => r.item));
  for (const cid of ['wood', 'fiber', 'fossil']) {
    for (const r of chainOf(cid)) assert.ok(!old.has(r.item), r.id + ' の品 ' + r.item + ' は既存の連鎖と重なる');
    assert.equal(new Set(chainOf(cid).map(r => r.item)).size, 6, cid + ' の中で品が重なる');
  }
  // 再利用する9種は、もとの連鎖の品であることまで固定する
  const reused = {
    wreck: [['leather', 'q1'], ['glue', 'q2'], ['drybalm', 'k2']],
    onsen: [['medicine', 's4'], ['tonicbase', 'a5'], ['warmstone', 'e5']],
    root: [['core1', 't2'], ['rainbowbrick', 'i4'], ['icecore', 'i3']],
  };
  for (const [cid, pairs] of Object.entries(reused)) {
    const items = chainOf(cid).map(r => r.item);
    assert.equal(new Set(items).size, 6, cid + ' の中で品が重なる');
    for (const [item, from] of pairs) {
      assert.ok(items.includes(item), cid + ' が再利用の品 ' + item + ' を使っていない');
      assert.equal(G.requestById(from).item, item, item + ' のもとの依頼 ' + from + ' がちがう');
    }
    for (const item of items) {
      if (!pairs.some(([p]) => p === item)) assert.ok(!old.has(item), cid + ' の品 ' + item + ' は文書化されていない再利用');
    }
  }
});

test('第1章では新しい連鎖は出ず、開始章から開く', () => {
  const s = G.newGame();
  for (const id of ['u1', 'v1', 'w1', 'x1', 'y1', 'z1']) assert.equal(G.requestState(s, G.requestById(id)), 'locked', id + ' が第1章で出ている');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 1;
  for (const id of ['u1', 'v1', 'w1']) assert.equal(G.requestState(s, G.requestById(id)), 'open', id + ' が第2章で開かない');
  for (const id of ['x1', 'y1', 'z1']) assert.equal(G.requestState(s, G.requestById(id)), 'locked', id + ' が第2章で出ている');
  s.chapter = 2;
  assert.equal(G.requestState(s, G.requestById('x1')), 'open', 'x1 が第3章で開かない');
  assert.equal(G.requestState(s, G.requestById('y1')), 'locked', 'y1 が第3章で出ている');
  s.chapter = 3;
  assert.equal(G.requestState(s, G.requestById('y1')), 'open', 'y1 が第4章で開かない');
  assert.equal(G.requestState(s, G.requestById('z1')), 'locked', 'z1 が第4章で出ている');
  assert.equal(G.requestState(s, G.requestById('y6')), 'locked', 'y6 が第4章で出ている');
  s.chapter = 4;
  assert.equal(G.requestState(s, G.requestById('z1')), 'open', 'z1 が第5章で開かない');
  s.chapter = 5;
  assert.equal(G.requestState(s, G.requestById('y6')), 'locked', 'y6 が第6章で出ている');
  assert.equal(G.requestState(s, G.requestById('z6')), 'locked', 'z6 が第6章で出ている');
  s.chapter = 6;
  assert.equal(G.requestState(s, G.requestById('y6')), 'wait', 'y6 は第7章でも前の依頼が残れば出ない');
  assert.equal(G.requestState(s, G.requestById('z6')), 'wait', 'z6 は第7章でも前の依頼が残れば出ない');
  // 第6章では新しい6連鎖の最初の依頼が全部開いている(appraise の追加で aa1、master の追加で ab1 も加わる)
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1', 'b1', 'c1', 'e1', 'f1', 'p1', 'q1', 'r1', 's1', 't1', 'u1', 'v1', 'w1', 'x1', 'y1', 'z1', 'aa1', 'ab1', 'ad1', 'ae1', 'af1', 'ag1'], '第6章の受付中一覧がちがう');
});

test('木材の連鎖は納品で報酬と次の依頼が出る', () => {
  const s = G.newGame(); s.chapter = 1;
  const u1 = G.requestById('u1');
  assert.equal(G.deliver(s, 'u1').ok, false, '品がないと納められない');
  s.inv.push({ uid: s.uid++, id: 'pinwheel', q: 90, traits: [] }); // 品質が足りない
  assert.equal(G.deliverableCount(s, u1), 0);
  s.inv.push({ uid: s.uid++, id: 'pinwheel', q: 150, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'pinwheel', q: 120, traits: [] });
  assert.equal(G.deliverableCount(s, u1), 2);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('pinwheel'));
  const r = G.deliver(s, 'u1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(80 * rate));
  assert.equal(r.reward.gem, Math.round(4 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'u2', '次の依頼が出る');
  // 杖はお気に入りにすると納められない
  s.inv.push({ uid: s.uid++, id: 'staff1', q: 200, traits: [] });
  s.fav.staff1 = true;
  assert.equal(G.deliverableCount(s, G.requestById('u2')), 0, 'お気に入りは納められない');
  delete s.fav.staff1;
  assert.equal(G.deliverableCount(s, G.requestById('u2')), 1);
});

test('3件目のお礼に月露がもらえ、最後の納品では次はない', () => {
  const s = G.newGame(); s.chapter = 2;
  for (const id of ['w1', 'w2']) s.requests.done[id] = true;
  const w3 = G.requestById('w3');
  assert.equal(G.requestState(s, w3), 'open');
  s.inv.push({ uid: s.uid++, id: 'sickle', q: 250, traits: [] });
  const r = G.deliver(s, 'w3');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.given.length, 2, '月露が2個もらえる');
  assert.ok(r.reward.given.every(it => it.id === 'moondew' && it.q === 150), '月露は品質150');
  assert.equal(r.next?.id, 'w4', '次の依頼が出る');
  // 地底の大樹の連鎖の最後まで納める
  const s2 = G.newGame(); s2.chapter = 6;
  for (const id of ['z1', 'z2', 'z3', 'z4', 'z5']) s2.requests.done[id] = true;
  const z6 = G.requestById('z6');
  assert.equal(G.requestState(s2, z6), 'open');
  s2.inv.push({ uid: s2.uid++, id: 'icecore', q: 400, traits: [] });
  const sp = s2.sp, gem = s2.gem;
  const rate = G.marketRate(s2, G.marketCatOf('icecore'));
  const r2 = G.deliver(s2, 'z6');
  assert.ok(r2.ok, r2.why);
  assert.equal(r2.reward.sp, Math.round(410 * rate));
  assert.equal(r2.reward.gem, Math.round(24 * rate));
  assert.equal(s2.sp, sp + r2.reward.sp);
  assert.equal(s2.gem, gem + r2.reward.gem);
  assert.equal(r2.next, null, '連鎖の最後に次はない');
});

test('魔物の素材の連鎖は再利用の品でも納められる', () => {
  const s = G.newGame(); s.chapter = 2;
  const x1 = G.requestById('x1');
  s.inv.push({ uid: s.uid++, id: 'leather', q: 120, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'leather', q: 110, traits: [] });
  const r = G.deliver(s, 'x1');
  assert.ok(r.ok, r.why);
  assert.equal(r.next?.id, 'x2', '次の依頼が出る');
  // 湯治の連鎖の最後の懐炉石も再利用の品で納められる
  const s2 = G.newGame(); s2.chapter = 6;
  for (const id of ['y1', 'y2', 'y3', 'y4', 'y5']) s2.requests.done[id] = true;
  s2.inv.push({ uid: s2.uid++, id: 'warmstone', q: 400, traits: [] });
  const r2 = G.deliver(s2, 'y6');
  assert.ok(r2.ok, r2.why);
  assert.equal(r2.next, null, '連鎖の最後に次はない');
});

console.log(`test70_requests: ${n} tests passed`);
