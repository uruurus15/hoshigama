// tests/test46_requests.mjs — 星の塔の番人テルの依頼の連鎖
// 塔の tier 8 の中間素材と塔のてっぺんにふさわしい杖を求める6件の連鎖(n1〜n6)。6件とも第9章から開く。
// tier 8 レシピの心得は第9章からしか覚えられないため、第8章の3件を tier 7 の素材にする案はやめ、
// 6件すべて第9章の tier 8 品にした(第8章の3件に使おうとした竜革・灼鉄・炎の核は、赤火の山の連鎖 m1〜m3 と重なるため)。
// 要求品はすべて心得レシピで、既存の13連鎖の品と重ならない。
// node tests/test46_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { SKILLS, START_RECIPES, CAPS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const chain = G.REQUESTS.filter(r => r.chain === 'tower');

test('新連鎖 tower は6件で、品はすべて塔の tier 8 の中間素材・杖の心得レシピ', () => {
  const c = G.REQUEST_CHAINS.find(c => c.id === 'tower');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'テル');
  assert.deepEqual(chain.map(r => r.id), ['n1', 'n2', 'n3', 'n4', 'n5', 'n6']);
  for (const id of ['suncharm', 'sunmirror', 'sunstaff']) assert.ok(!chain.some(r => r.item === id), '第5章の看板の品 ' + id + ' を要求している');
  for (const r of chain) {
    const rec = RECIPES[r.item];
    assert.ok(rec, r.id + ' の品がない');
    assert.ok(['material', 'weapon'].includes(rec.kind), r.id + ' は中間素材・杖ではない');
    assert.ok(!['key', 'explore'].includes(rec.kind), r.id + ' は物語の品');
    assert.ok(!r.item.startsWith('x_'), r.id + ' はひらめき品');
    assert.notEqual(r.item, 'sunmirror', r.id + ' は第5章の主の攻略の要の品');
    assert.equal(r.ch, 8, r.id + ' は第9章からの依頼ではない');
    assert.equal(rec.tier, 8, r.id + ' は第9章の塔の品ではない(tier ' + rec.tier + ')');
    assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
    assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
  }
});

test('新連鎖の品は既存の13連鎖の品と重ならない', () => {
  // seeker・detour は後の連鎖で、品を特性の切り口で再利用しているため「既存」から除く(星鋼を ae5、星鋼を ag6 で再利用している)
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'tower' && r.chain !== 'seeker' && r.chain !== 'detour').map(r => r.item));
  for (const r of chain) assert.ok(!old.has(r.item), r.id + ' の品 ' + r.item + ' は既存の連鎖と重なる');
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
  // 第9章の装備・道具の連鎖(バル g5・g6、ソラ h5・h6)の品とも重ならない
  for (const id of ['staff3', 'coat4', 'aurora', 'nova']) assert.ok(!chain.some(r => r.item === id), '第9章の連鎖の品 ' + id + ' と重なる');
  // 赤火の山の連鎖(m1〜m3)の品とも重ならない
  for (const id of ['drakeleather', 'hellingot', 'firecore']) assert.ok(!chain.some(r => r.item === id), '赤火の山の連鎖の品 ' + id + ' と重なる');
});

test('第8章までは出ず、第9章から開く', () => {
  const s = G.newGame();
  const n1 = G.REQUESTS.find(r => r.id === 'n1');
  assert.equal(G.requestState(s, n1), 'locked', '第1章ではまだ出ない');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 7;
  assert.equal(G.requestState(s, n1), 'locked', '第8章でもまだ出ない');
  assert.ok(!G.availableRequests(s).some(r => r.id === 'n1'));
  s.chapter = 8;
  assert.equal(G.requestState(s, n1), 'open', '第9章から開く');
});

test('星の塔の番人テルの依頼は納品で報酬と次の依頼が出る', () => {
  const s = G.newGame(); s.chapter = 8;
  const n1 = G.REQUESTS.find(r => r.id === 'n1');
  assert.equal(G.deliver(s, 'n1').ok, false, '品がないと納められない');
  s.inv.push({ uid: s.uid++, id: 'stardust', q: 500, traits: [] }); // 品質が足りない
  assert.equal(G.deliverableCount(s, n1), 0);
  s.inv.push({ uid: s.uid++, id: 'stardust', q: 600, traits: [] });
  assert.equal(G.deliverableCount(s, n1), 1, '二つ要るのでまだ足りない');
  s.inv.push({ uid: s.uid++, id: 'stardust', q: 560, traits: [] });
  assert.equal(G.deliverableCount(s, n1), 2);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('stardust'));
  const r = G.deliver(s, 'n1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(300 * rate));
  assert.equal(r.reward.gem, Math.round(15 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'n2', '次の依頼が出る');
});

test('連鎖の途中でお礼に月露がもらえる', () => {
  const s = G.newGame(); s.chapter = 8;
  for (const id of ['n1', 'n2']) s.requests.done[id] = true;
  const n3 = G.REQUESTS.find(r => r.id === 'n3');
  assert.equal(G.requestState(s, n3), 'open');
  s.inv.push({ uid: s.uid++, id: 'starsteel', q: 700, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'starsteel', q: 660, traits: [] });
  const r = G.deliver(s, 'n3');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.given.length, 2, '月露が2個もらえる');
  assert.ok(r.reward.given.every(it => it.id === 'moondew' && it.q === 150), '月露は品質150');
  assert.equal(r.next?.id, 'n4', '次の依頼が出る');
});

test('装備中の杖は納められない', () => {
  const s = G.newGame(); s.chapter = 8;
  for (const id of ['n1', 'n2', 'n3', 'n4', 'n5']) s.requests.done[id] = true;
  const n6 = G.REQUESTS.find(r => r.id === 'n6');
  const it = { uid: s.uid++, id: 'staff4', q: 800, traits: [] }; s.inv.push(it);
  assert.equal(G.deliverableCount(s, n6), 1);
  assert.ok(G.equip(s, it.uid), '杖を装備できる');
  assert.equal(G.deliverableCount(s, n6), 0, '装備中は納められない');
  assert.ok(G.equip(s, it.uid), '杖を外せる');
  assert.equal(G.deliverableCount(s, n6), 1);
});

test('連鎖の最後まで進めると次はない', () => {
  const s = G.newGame(); s.chapter = 8;
  for (const id of ['n1', 'n2', 'n3', 'n4', 'n5']) s.requests.done[id] = true;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'n6')), 'open');
  s.inv.push({ uid: s.uid++, id: 'staff4', q: 800, traits: [] });
  const rate = G.marketRate(s, G.marketCatOf('staff4')); // 納品で相場が下がるので、納める前に取る
  const last = G.deliver(s, 'n6');
  assert.ok(last.ok, last.why);
  assert.equal(last.reward.sp, Math.round(600 * rate));
  assert.equal(last.next, null, '連鎖の最後に次はない');
});

console.log(`test46_requests: ${n} tests passed`);
