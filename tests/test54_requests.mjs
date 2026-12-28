// tests/test54_requests.mjs — 露の森の木こりヒノの依頼の連鎖
// 森の素材でできた中間素材を求める6件の連鎖(q1〜q6)。第2章から開く。
// 実測の結果、tier 1 で未使用かつ心得レシピありの中間素材はなめし革・にかわ・若葉の精髄・
// 草の染め水・貝の粉のちょうど5種だった。6件目は、なめし革を環に使う革の胴着で補った
// (防具なので1個納め、身に着けたものは納められない)。いずれも tier 1 なので第2章(ch 1)から
// 心得で覚えられ、連鎖も第2章から始まる。第8章開始ではないので「その地方の品」という
// 縛りは序盤から生きる(森の素材でできた中間素材だけを求める)。
// 報酬は開始章に合わせた額(SP 80→320・ジェム 4→18)。3件目にお礼に月露2個・品質150。
// 要求品はすべて心得レシピで、既存の16連鎖の品と第5章の看板3品と重ならない。
// 中間素材は装備できないので、納められない場合の確認はお気に入りで行う。
// 開始章を第2章にしたため、tests/test.mjs と tests/test36_requests.mjs の
// 受付中一覧の期待値に q1 が加わる(仕様変更への追従で、期待値を弱める変更ではない)。
// node tests/test54_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { SKILLS, START_RECIPES, CAPS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const chain = G.REQUESTS.filter(r => r.chain === 'forest');

test('新連鎖 forest は6件で、品はすべて森の中間素材と革の胴着の心得レシピ', () => {
  const c = G.REQUEST_CHAINS.find(c => c.id === 'forest');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'ヒノ');
  assert.deepEqual(chain.map(r => r.id), ['q1', 'q2', 'q3', 'q4', 'q5', 'q6']);
  for (const id of ['suncharm', 'sunmirror', 'sunstaff']) assert.ok(!chain.some(r => r.item === id), '第5章の看板の品 ' + id + ' を要求している');
  for (const r of chain) {
    const rec = RECIPES[r.item];
    assert.ok(rec, r.id + ' の品がない');
    assert.ok(!r.item.startsWith('x_'), r.id + ' はひらめき品');
    assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
    assert.equal(rec.tier, 1, r.id + ' は tier 1 の品ではない(tier ' + rec.tier + ')');
    assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
  }
  // 5件は中間素材で2個納め、最後の革の胴着は防具で1個納め
  assert.deepEqual(chain.map(r => RECIPES[r.item].kind), ['material', 'material', 'material', 'material', 'material', 'armor']);
  assert.deepEqual(chain.map(r => r.n), [2, 2, 2, 2, 2, 1]);
  // 第2章の2件は第2章から、第3章の2件は第3章から、第4章の2件は第4章から
  assert.deepEqual(chain.map(r => r.ch), [1, 1, 2, 2, 3, 3]);
  assert.deepEqual(chain.map(r => r.item), ['leather', 'glue', 'essence1', 'dyewater', 'bonemeal', 'leathercoat']);
  // 革の胴着はなめし革を環に使う、連鎖の品でできた品
  assert.ok(RECIPES.leathercoat.rings.some(g => g.need === 'leather'), '革の胴着はなめし革を使わない');
});

test('新連鎖の品は wreck 連鎖の再利用2種を除いて既存の16連鎖の品と重ならない', () => {
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'forest').map(r => r.item));
  // なめし革となにかわだけは、朽ち船の入り江の漂着物集めシズクの連鎖(wreck)で
  // 再利用されている(未使用の品27種に対して6連鎖×6件=36枠のため、9枠は再利用で
  // 補った仕様変更)。再利用されるのはこの2種だけで、ほかの品の重なりは許さない
  const reused = { leather: 'x1', glue: 'x2' };
  for (const r of chain) {
    if (!old.has(r.item)) continue;
    assert.ok(reused[r.item] && G.requestById(reused[r.item]).item === r.item, r.id + ' の品 ' + r.item + ' は既存の連鎖と重なる');
  }
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
  // 第5章の看板3品を使っていない
  for (const id of ['suncharm', 'sunmirror', 'sunstaff']) assert.ok(!chain.some(r => r.item === id), '第5章の看板の品 ' + id + ' を要求している');
  // tier 0 の未使用品(木の実油・より糸・煎じ薬種・はぜ粉・松やに玉)と tier 3 の未使用品(鉄糸の織物・岩の核・磨き硝子・銅の針金)を使っていない
  for (const id of ['oil', 'cordage', 'medicine', 'blackpowder', 'pineball', 'steelcloth', 'core1', 'lens', 'copperwire']) assert.ok(!chain.some(r => r.item === id), 'ほかの章の品 ' + id + ' を要求している');
});

test('第1章までは出ず、第2章から開く', () => {
  const s = G.newGame();
  const q1 = G.REQUESTS.find(r => r.id === 'q1');
  assert.equal(G.requestState(s, q1), 'locked', '第1章ではまだ出ない');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 1;
  assert.equal(G.requestState(s, q1), 'open', '第2章から開く');
  // 第3章の2件は第2章ではまだ出ない
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'q3')), 'locked', '第3章の依頼は第2章ではまだ出ない');
  s.chapter = 2;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'q3')), 'wait', '第3章でも前の依頼が残れば次は出ない');
});

test('露の森の木こりヒノの依頼は納品で報酬と次の依頼が出る', () => {
  const s = G.newGame(); s.chapter = 1;
  const q1 = G.REQUESTS.find(r => r.id === 'q1');
  assert.equal(G.deliver(s, 'q1').ok, false, '品がないと納められない');
  s.inv.push({ uid: s.uid++, id: 'leather', q: 90, traits: [] }); // 品質が足りない
  assert.equal(G.deliverableCount(s, q1), 0);
  s.inv.push({ uid: s.uid++, id: 'leather', q: 150, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'leather', q: 120, traits: [] });
  assert.equal(G.deliverableCount(s, q1), 2);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('leather'));
  const r = G.deliver(s, 'q1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(80 * rate));
  assert.equal(r.reward.gem, Math.round(4 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'q2', '次の依頼が出る');
});

test('連鎖の途中でお礼に月露がもらえる', () => {
  const s = G.newGame(); s.chapter = 1;
  for (const id of ['q1', 'q2']) s.requests.done[id] = true;
  const q3 = G.REQUESTS.find(r => r.id === 'q3');
  assert.equal(G.requestState(s, q3), 'locked', '第3章の依頼は第2章ではまだ出ない');
  s.chapter = 2;
  assert.equal(G.requestState(s, q3), 'open');
  s.inv.push({ uid: s.uid++, id: 'essence1', q: 250, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'essence1', q: 220, traits: [] });
  const r = G.deliver(s, 'q3');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.given.length, 2, '月露が2個もらえる');
  assert.ok(r.reward.given.every(it => it.id === 'moondew' && it.q === 150), '月露は品質150');
  assert.equal(r.next?.id, 'q4', '同じ第3章の次の依頼が出る');
  s.inv.push({ uid: s.uid++, id: 'dyewater', q: 300, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'dyewater', q: 280, traits: [] });
  const r2 = G.deliver(s, 'q4');
  assert.ok(r2.ok, r2.why);
  assert.equal(r2.next, null, '次の依頼は第4章のものなので、第3章のいまはまだ出ない');
  s.chapter = 3;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'q5')), 'open', '第4章になると次の依頼が開く');
});

test('お気に入りの中間素材は納められない', () => {
  const s = G.newGame(); s.chapter = 1;
  const q1 = G.REQUESTS.find(r => r.id === 'q1');
  s.inv.push({ uid: s.uid++, id: 'leather', q: 150, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'leather', q: 120, traits: [] });
  assert.equal(G.deliverableCount(s, q1), 2);
  s.fav.leather = true;
  assert.equal(G.deliverableCount(s, q1), 0, 'お気に入りは納められない');
  delete s.fav.leather;
  assert.equal(G.deliverableCount(s, q1), 2);
});

test('連鎖の最後まで進めると次はない', () => {
  const s = G.newGame(); s.chapter = 3;
  for (const id of ['q1', 'q2', 'q3', 'q4', 'q5']) s.requests.done[id] = true;
  const q6 = G.REQUESTS.find(r => r.id === 'q6');
  assert.equal(G.requestState(s, q6), 'open');
  // 身に着けた革の胴着は納められない
  const coat = { uid: s.uid++, id: 'leathercoat', q: 400, traits: [] };
  s.inv.push(coat);
  assert.equal(G.deliverableCount(s, q6), 1);
  assert.ok(G.equip(s, coat.uid), '革の胴着を身に着けられる');
  assert.equal(G.deliverableCount(s, q6), 0, '身に着けたものは納められない');
  assert.ok(G.equip(s, coat.uid), '外すこともできる');
  assert.equal(G.deliverableCount(s, q6), 1);
  const rate = G.marketRate(s, G.marketCatOf('leathercoat')); // 納品で相場が下がるので、納める前に取る
  const last = G.deliver(s, 'q6');
  assert.ok(last.ok, last.why);
  assert.equal(last.reward.sp, Math.round(320 * rate));
  assert.equal(last.next, null, '連鎖の最後に次はない');
});

console.log(`test54_requests: ${n} tests passed`);
