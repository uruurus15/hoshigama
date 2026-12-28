// tests/test67_requests.mjs — 灯らずの鉱山の坑夫ドウの依頼の連鎖
// 鉱山の素材でできた中間素材と、坑道の道具を求める6件の連鎖(t1〜t6)。第4章から開く。
// 実測の結果、tier 3 で未使用かつ心得レシピありの中間素材は鉄糸の織物・岩の核・
// 磨き硝子・銅の針金の4種で、いずれも第4章(ch 3)の心得で覚えられる。磨き硝子だけは
// 使わない。磨き硝子は第5章の看板の品・陽鏡の必須の環で要る中間素材で、バッチ58・60で
// おまかせ投入の代用品から守り、図鑑の案内でも「陽鏡に要る」と数えている。連鎖が
// 第4章から開いて陽鏡の直前に磨き硝子2個の納品を求めると、「取っておくもの」と
// 「納めるもの」がぶつかる。磨き硝子は作り直せるので詰みにはならないが、案内とぶつかる
// 摩擦は避けたい。補いの候補のうち磁石独楽と歯車の護符もレシピに磨き硝子の環
// (必須ではない)があるので避け、磨き硝子を環に使わない穿ち錐・つるはし杖・
// 鎖編みの胴で補った。鎖編みの胴は必須の環で鉄糸の織物を要るので、t1 の品を編んで
// 仕立てる流れになる。つるはし杖はユノの杖、鎖編みの胴は鎧なので、装備中のものは
// 納められず、予備をひとつ作ることになる。
// 章は [3,3,4,4,5,5]、品質は lake・forest・hunt・windmill と同じ 100→350 の並び
// (各章の値はどれも先行する連鎖に前例がある)。報酬は forest(第2章開始 SP 80→320・
// ジェム 4→18)と lake(第3章開始 SP 100→350・ジェム 5→20)の伸び(+20/+30、
// ジェム +1/+2)を第4章開始に延ばして SP 120→380・ジェム 6→22。
// 3件目にお礼に月露2個・品質150。
// 要求品はすべて心得レシピで、既存の19連鎖の品と第5章の看板3品と重ならない。
// 開始章を第4章にしたため、tests/test.mjs と tests/test36_requests.mjs の
// 受付中一覧の期待値に t1 が加わる(仕様変更への追従で、期待値を弱める変更ではない)。
// node tests/test67_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { SKILLS, START_RECIPES, CAPS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const chain = G.REQUESTS.filter(r => r.chain === 'mine');

test('新連鎖 mine は6件で、品はすべて鉱山の tier 3 の心得レシピ', () => {
  const c = G.REQUEST_CHAINS.find(c => c.id === 'mine');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'ドウ');
  assert.deepEqual(chain.map(r => r.id), ['t1', 't2', 't3', 't4', 't5', 't6']);
  for (const id of ['suncharm', 'sunmirror', 'sunstaff']) assert.ok(!chain.some(r => r.item === id), '第5章の看板の品 ' + id + ' を要求している');
  assert.deepEqual(chain.map(r => r.item), ['steelcloth', 'core1', 'copperwire', 'drill', 'pickstaff', 'chainmail']);
  assert.deepEqual(chain.map(r => r.ch), [3, 3, 4, 4, 5, 5]);
  assert.deepEqual(chain.map(r => r.q), [100, 150, 200, 250, 300, 350]);
  assert.deepEqual(chain.map(r => r.n), [2, 2, 2, 2, 1, 1]);
  assert.deepEqual(chain.map(r => r.reward.sp), [120, 160, 200, 260, 300, 380]);
  assert.deepEqual(chain.map(r => r.reward.gem), [6, 10, 12, 15, 18, 22]);
  for (const r of chain) {
    const rec = RECIPES[r.item];
    assert.ok(rec, r.id + ' の品がない');
    assert.ok(!r.item.startsWith('x_'), r.id + ' はひらめき品');
    assert.ok(!['key', 'explore'].includes(rec.kind), r.id + ' は物語の品');
    assert.ok(SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
    assert.equal(rec.tier, 3, r.id + ' は tier 3 の品ではない(tier ' + rec.tier + ')');
    assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
  }
  // 3種の中間素材は material、穿ち錐は item、つるはし杖は weapon、鎖編みの胴は armor
  assert.deepEqual(chain.map(r => RECIPES[r.item].kind), ['material', 'material', 'material', 'item', 'weapon', 'armor']);
  // 4種とも第4章の心得で覚えられる
  for (const id of ['steelcloth', 'core1', 'copperwire', 'drill', 'pickstaff', 'chainmail']) {
    assert.ok(SKILLS.some(k => k.id === 'r_' + id && k.ch === 3), id + ' の心得は第4章から覚えられるものではない');
  }
  // どれもはじめから覚えているレシピではない
  for (const r of chain) assert.ok(!START_RECIPES.includes(r.item), r.id + ' ははじめから覚えているレシピ');
});

test('新連鎖の品は root 連鎖の再利用1種を除いて既存の19連鎖の品と重ならず、磨き硝子を使わない', () => {
  // master は後の連鎖で、品を特性の切り口で再利用しているため「既存」から除く(鎖編みの胴を ab2 で再利用している)
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'mine' && r.chain !== 'master').map(r => r.item));
  // 岩の核だけは、地底の大樹の樹守ネムの連鎖(root)で再利用されている
  // (未使用の品27種に対して6連鎖×6件=36枠のため、9枠は再利用で補った仕様変更)。
  // 再利用されるのはこの1種だけで、ほかの品の重なりは許さない
  for (const r of chain) {
    if (!old.has(r.item)) continue;
    assert.ok(r.item === 'core1' && G.requestById('z1').item === 'core1', r.id + ' の品 ' + r.item + ' は既存の連鎖と重なる');
  }
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
  // 第5章の看板3品を使っていない
  for (const id of ['suncharm', 'sunmirror', 'sunstaff']) assert.ok(!chain.some(r => r.item === id), '第5章の看板の品 ' + id + ' を要求している');
  // 磨き硝子は陽鏡の必須の環で要る中間素材なので、連鎖の要求品には使わない
  assert.ok(!chain.some(r => r.item === 'lens'), '磨き硝子を要求している');
  // 補いの候補のうち、レシピに磨き硝子の環がある磁石独楽・歯車の護符も使わない
  for (const id of ['magnet', 'gearcharm']) assert.ok(!chain.some(r => r.item === id), id + ' を要求している');
  // tier 3 の未使用中間素材4種のうち、磨き硝子以外は全部使っている
  for (const id of ['steelcloth', 'core1', 'copperwire']) assert.ok(chain.some(r => r.item === id), id + ' を使っていない');
  // 補いの3品はどれもレシピに磨き硝子の環がない
  for (const id of ['drill', 'pickstaff', 'chainmail']) {
    assert.ok(!RECIPES[id].rings.some(g => g.need === 'lens'), id + ' のレシピに磨き硝子の環がある');
  }
  // 鎖編みの胴は必須の環で鉄糸の織物を要るので、t1 の品を編んで仕立てる流れになる
  assert.ok(RECIPES.chainmail.rings.some(g => g.need === 'steelcloth' && g.ess), '鎖編みの胴の必須の環に鉄糸の織物がない');
});

test('第3章までは出ず、第4章から開く', () => {
  const s = G.newGame();
  const t1 = G.REQUESTS.find(r => r.id === 't1');
  assert.equal(G.requestState(s, t1), 'locked', '第1章ではまだ出ない');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 2;
  assert.equal(G.requestState(s, t1), 'locked', '第3章でもまだ出ない');
  assert.ok(!G.availableRequests(s).some(r => r.id === 't1'));
  s.chapter = 3;
  assert.equal(G.requestState(s, t1), 'open', '第4章から開く');
  // 第5章の3件目は第4章ではまだ出ない
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 't3')), 'locked', '第5章の依頼は第4章ではまだ出ない');
  s.chapter = 4;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 't3')), 'wait', '第5章でも前の依頼が残れば次は出ない');
});

test('灯らずの鉱山の坑夫ドウの依頼は納品で報酬と次の依頼が出る', () => {
  const s = G.newGame(); s.chapter = 3;
  const t1 = G.REQUESTS.find(r => r.id === 't1');
  assert.equal(G.deliver(s, 't1').ok, false, '品がないと納められない');
  s.inv.push({ uid: s.uid++, id: 'steelcloth', q: 90, traits: [] }); // 品質が足りない
  assert.equal(G.deliverableCount(s, t1), 0);
  s.inv.push({ uid: s.uid++, id: 'steelcloth', q: 150, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'steelcloth', q: 120, traits: [] });
  assert.equal(G.deliverableCount(s, t1), 2);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('steelcloth'));
  const r = G.deliver(s, 't1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(120 * rate));
  assert.equal(r.reward.gem, Math.round(6 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 't2', '次の依頼が出る');
});

test('連鎖の途中でお礼に月露がもらえる', () => {
  const s = G.newGame(); s.chapter = 3;
  for (const id of ['t1', 't2']) s.requests.done[id] = true;
  const t3 = G.REQUESTS.find(r => r.id === 't3');
  assert.equal(G.requestState(s, t3), 'locked', '第5章の依頼は第4章ではまだ出ない');
  s.chapter = 4;
  assert.equal(G.requestState(s, t3), 'open');
  s.inv.push({ uid: s.uid++, id: 'copperwire', q: 250, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'copperwire', q: 220, traits: [] });
  const r = G.deliver(s, 't3');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.given.length, 2, '月露が2個もらえる');
  assert.ok(r.reward.given.every(it => it.id === 'moondew' && it.q === 150), '月露は品質150');
  assert.equal(r.next?.id, 't4', '同じ第5章の次の依頼が出る');
  s.inv.push({ uid: s.uid++, id: 'drill', q: 300, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'drill', q: 280, traits: [] });
  const r2 = G.deliver(s, 't4');
  assert.ok(r2.ok, r2.why);
  assert.equal(r2.next, null, '次の依頼は第6章のものなので、第5章のいまはまだ出ない');
  s.chapter = 5;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 't5')), 'open', '第6章になると次の依頼が開く');
});

test('お気に入りの中間素材は納められない', () => {
  const s = G.newGame(); s.chapter = 3;
  const t1 = G.REQUESTS.find(r => r.id === 't1');
  s.inv.push({ uid: s.uid++, id: 'steelcloth', q: 150, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'steelcloth', q: 120, traits: [] });
  assert.equal(G.deliverableCount(s, t1), 2);
  s.fav.steelcloth = true;
  assert.equal(G.deliverableCount(s, t1), 0, 'お気に入りは納められない');
  delete s.fav.steelcloth;
  assert.equal(G.deliverableCount(s, t1), 2);
});

test('装備中の杖・鎧は納められない', () => {
  const s = G.newGame(); s.chapter = 5;
  const t5 = G.REQUESTS.find(r => r.id === 't5');
  const it = { uid: s.uid++, id: 'pickstaff', q: 350, traits: [] }; s.inv.push(it);
  assert.equal(G.deliverableCount(s, t5), 1);
  assert.ok(G.equip(s, it.uid), '杖を装備できる');
  assert.equal(G.deliverableCount(s, t5), 0, '装備中は納められない');
  assert.ok(G.equip(s, it.uid), '杖を外せる');
  assert.equal(G.deliverableCount(s, t5), 1);
  const t6 = G.REQUESTS.find(r => r.id === 't6');
  const coat = { uid: s.uid++, id: 'chainmail', q: 400, traits: [] }; s.inv.push(coat);
  assert.ok(G.equip(s, coat.uid), '鎧を装備できる');
  assert.equal(G.deliverableCount(s, t6), 0, '装備中の鎧は納められない');
});

test('連鎖の最後まで進めると次はない', () => {
  const s = G.newGame(); s.chapter = 5;
  for (const id of ['t1', 't2', 't3', 't4', 't5']) s.requests.done[id] = true;
  const t6 = G.REQUESTS.find(r => r.id === 't6');
  assert.equal(G.requestState(s, t6), 'open');
  s.inv.push({ uid: s.uid++, id: 'chainmail', q: 400, traits: [] });
  assert.equal(G.deliverableCount(s, t6), 1);
  const rate = G.marketRate(s, G.marketCatOf('chainmail')); // 納品で相場が下がるので、納める前に取る
  const last = G.deliver(s, 't6');
  assert.ok(last.ok, last.why);
  assert.equal(last.reward.sp, Math.round(380 * rate));
  assert.equal(last.next, null, '連鎖の最後に次はない');
});

console.log(`test67_requests: ${n} tests passed`);
