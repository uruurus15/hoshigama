// tests/test50_requests.mjs — 鏡ヶ湖の漁師ナギの依頼の連鎖
// 湖の素材でできた中間素材を求める6件の連鎖(p1〜p6)。第3章から開く。
// 実測の結果、tier 2 で未使用かつ心得レシピありの中間素材は水硝子・魚醤・水蜘蛛の糸・
// 真珠粉・絹わた・かため炭のちょうど6種だった。いずれも tier 2 なので第3章(ch 2)から
// 心得で覚えられ、連鎖も第3章から始まる。第8章開始ではないので「その地方の品」という
// 縛りは序盤から生きる(湖の素材でできた中間素材だけを求める)。
// 報酬は開始章に合わせた額(SP 100→350・ジェム 5→20)。3件目にお礼に月露2個・品質150。
// 要求品はすべて心得レシピで、既存の15連鎖の品と第5章の看板3品と重ならない。
// 中間素材は装備できないので、納められない場合の確認はお気に入りで行う。
// 開始章を第3章にしたため、tests/test.mjs と tests/test36_requests.mjs の
// 受付中一覧の期待値に p1 が加わる(仕様変更への追従で、期待値を弱める変更ではない)。
// node tests/test50_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { SKILLS, START_RECIPES, CAPS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const chain = G.REQUESTS.filter(r => r.chain === 'lake');

test('新連鎖 lake は6件で、品はすべて湖の中間素材の心得レシピ', () => {
  const c = G.REQUEST_CHAINS.find(c => c.id === 'lake');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'ナギ');
  assert.deepEqual(chain.map(r => r.id), ['p1', 'p2', 'p3', 'p4', 'p5', 'p6']);
  for (const id of ['suncharm', 'sunmirror', 'sunstaff']) assert.ok(!chain.some(r => r.item === id), '第5章の看板の品 ' + id + ' を要求している');
  for (const r of chain) {
    const rec = RECIPES[r.item];
    assert.ok(rec, r.id + ' の品がない');
    assert.equal(rec.kind, 'material', r.id + ' は中間素材ではない');
    assert.ok(!r.item.startsWith('x_'), r.id + ' はひらめき品');
    assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
    assert.equal(rec.tier, 2, r.id + ' は tier 2 の中間素材ではない(tier ' + rec.tier + ')');
    assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
    assert.equal(r.n, 2, r.id + ' は2個納める頼みではない');
  }
  // 第3章の2件は第3章から、第4章の2件は第4章から、第5章の2件は第5章から
  assert.deepEqual(chain.map(r => r.ch), [2, 2, 3, 3, 4, 4]);
  assert.deepEqual(chain.map(r => r.item), ['glass', 'pickle', 'twine', 'pearlpowder', 'silkfloss', 'charcoal']);
});

test('新連鎖の品は既存の15連鎖の品と重ならない', () => {
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'lake').map(r => r.item));
  for (const r of chain) assert.ok(!old.has(r.item), r.id + ' の品 ' + r.item + ' は既存の連鎖と重なる');
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
  // 第5章の看板3品を使っていない
  for (const id of ['suncharm', 'sunmirror', 'sunstaff']) assert.ok(!chain.some(r => r.item === id), '第5章の看板の品 ' + id + ' を要求している');
  // tier 2 の未使用・心得あり中間素材はこの6種だけ(実測)。tier 3 の未使用品(鉄糸の織物・岩の核・磨き硝子・銅の針金)を使っていない
  for (const id of ['steelcloth', 'core1', 'lens', 'copperwire']) assert.ok(!chain.some(r => r.item === id), 'tier 3 の品 ' + id + ' を要求している');
});

test('第2章までは出ず、第3章から開く', () => {
  const s = G.newGame();
  const p1 = G.REQUESTS.find(r => r.id === 'p1');
  assert.equal(G.requestState(s, p1), 'locked', '第1章ではまだ出ない');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 1;
  assert.equal(G.requestState(s, p1), 'locked', '第2章でもまだ出ない');
  assert.ok(!G.availableRequests(s).some(r => r.id === 'p1'));
  s.chapter = 2;
  assert.equal(G.requestState(s, p1), 'open', '第3章から開く');
  // 第4章の2件は第3章ではまだ出ない
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'p3')), 'locked', '第4章の依頼は第3章ではまだ出ない');
  s.chapter = 3;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'p3')), 'wait', '第4章でも前の依頼が残れば次は出ない');
});

test('鏡ヶ湖の漁師ナギの依頼は納品で報酬と次の依頼が出る', () => {
  const s = G.newGame(); s.chapter = 2;
  const p1 = G.REQUESTS.find(r => r.id === 'p1');
  assert.equal(G.deliver(s, 'p1').ok, false, '品がないと納められない');
  s.inv.push({ uid: s.uid++, id: 'glass', q: 90, traits: [] }); // 品質が足りない
  assert.equal(G.deliverableCount(s, p1), 0);
  s.inv.push({ uid: s.uid++, id: 'glass', q: 150, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'glass', q: 120, traits: [] });
  assert.equal(G.deliverableCount(s, p1), 2);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('glass'));
  const r = G.deliver(s, 'p1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(100 * rate));
  assert.equal(r.reward.gem, Math.round(5 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'p2', '次の依頼が出る');
});

test('連鎖の途中でお礼に月露がもらえる', () => {
  const s = G.newGame(); s.chapter = 2;
  for (const id of ['p1', 'p2']) s.requests.done[id] = true;
  const p3 = G.REQUESTS.find(r => r.id === 'p3');
  assert.equal(G.requestState(s, p3), 'locked', '第4章の依頼は第3章ではまだ出ない');
  s.chapter = 3;
  assert.equal(G.requestState(s, p3), 'open');
  s.inv.push({ uid: s.uid++, id: 'twine', q: 250, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'twine', q: 220, traits: [] });
  const r = G.deliver(s, 'p3');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.given.length, 2, '月露が2個もらえる');
  assert.ok(r.reward.given.every(it => it.id === 'moondew' && it.q === 150), '月露は品質150');
  assert.equal(r.next?.id, 'p4', '同じ第4章の次の依頼が出る');
  s.inv.push({ uid: s.uid++, id: 'pearlpowder', q: 300, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'pearlpowder', q: 280, traits: [] });
  const r2 = G.deliver(s, 'p4');
  assert.ok(r2.ok, r2.why);
  assert.equal(r2.next, null, '次の依頼は第5章のものなので、第4章のいまはまだ出ない');
  s.chapter = 4;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'p5')), 'open', '第5章になると次の依頼が開く');
});

test('お気に入りの中間素材は納められない', () => {
  const s = G.newGame(); s.chapter = 2;
  const p1 = G.REQUESTS.find(r => r.id === 'p1');
  s.inv.push({ uid: s.uid++, id: 'glass', q: 150, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'glass', q: 120, traits: [] });
  assert.equal(G.deliverableCount(s, p1), 2);
  s.fav.glass = true;
  assert.equal(G.deliverableCount(s, p1), 0, 'お気に入りは納められない');
  delete s.fav.glass;
  assert.equal(G.deliverableCount(s, p1), 2);
});

test('連鎖の最後まで進めると次はない', () => {
  const s = G.newGame(); s.chapter = 4;
  for (const id of ['p1', 'p2', 'p3', 'p4', 'p5']) s.requests.done[id] = true;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'p6')), 'open');
  s.inv.push({ uid: s.uid++, id: 'charcoal', q: 400, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'charcoal', q: 380, traits: [] });
  const rate = G.marketRate(s, G.marketCatOf('charcoal')); // 納品で相場が下がるので、納める前に取る
  const last = G.deliver(s, 'p6');
  assert.ok(last.ok, last.why);
  assert.equal(last.reward.sp, Math.round(350 * rate));
  assert.equal(last.next, null, '連鎖の最後に次はない');
});

console.log(`test50_requests: ${n} tests passed`);
