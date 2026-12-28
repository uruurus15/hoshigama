// tests/test44_requests.mjs — 硝子の庭の硝子職人エマの依頼の連鎖
// 庭の硝子・音・鏡にまつわる中間素材と品を求める6件の連鎖(l1〜l6)。第8章から開く。
// 要求品はすべて硝子の庭(tier 5)の中間素材と品の心得レシピで、既存の11連鎖の品と重ならない。
// node tests/test44_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { SKILLS, START_RECIPES, CAPS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const chain = G.REQUESTS.filter(r => r.chain === 'glass');

test('新連鎖 glass は6件で、品はすべて庭の中間素材・品・杖の心得レシピ', () => {
  const c = G.REQUEST_CHAINS.find(c => c.id === 'glass');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'エマ');
  assert.deepEqual(chain.map(r => r.id), ['l1', 'l2', 'l3', 'l4', 'l5', 'l6']);
  for (const r of chain) {
    const rec = RECIPES[r.item];
    assert.ok(rec, r.id + ' の品がない');
    assert.ok(['material', 'item', 'weapon'].includes(rec.kind), r.id + ' は中間素材・品・杖ではない');
    assert.ok(!['key', 'explore'].includes(rec.kind), r.id + ' は物語の品');
    assert.ok(!r.item.startsWith('x_'), r.id + ' はひらめき品');
    assert.notEqual(r.item, 'sunmirror', r.id + ' は第5章の主の攻略の要の品');
    assert.equal(rec.tier, 5, r.id + ' は硝子の庭の品ではない(tier ' + rec.tier + ')');
    assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
    assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
  }
});

test('新連鎖の品は既存の11連鎖の品と重ならない', () => {
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'glass').map(r => r.item));
  for (const r of chain) assert.ok(!old.has(r.item), r.id + ' の品 ' + r.item + ' は既存の連鎖と重なる');
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
});

test('第7章までは出ず、第8章から開く', () => {
  const s = G.newGame();
  const l1 = G.REQUESTS.find(r => r.id === 'l1');
  assert.equal(G.requestState(s, l1), 'locked', '第1章ではまだ出ない');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 6;
  assert.equal(G.requestState(s, l1), 'locked', '第7章でもまだ出ない');
  assert.ok(!G.availableRequests(s).some(r => r.id === 'l1'));
  s.chapter = 7;
  assert.equal(G.requestState(s, l1), 'open', '第8章から開く');
});

test('硝子職人エマの依頼は納品で報酬と次の依頼が出る', () => {
  const s = G.newGame(); s.chapter = 7;
  const l1 = G.REQUESTS.find(r => r.id === 'l1');
  assert.equal(G.deliver(s, 'l1').ok, false, '品がないと納められない');
  s.inv.push({ uid: s.uid++, id: 'crystalthread', q: 300, traits: [] }); // 品質が足りない
  assert.equal(G.deliverableCount(s, l1), 0);
  s.inv.push({ uid: s.uid++, id: 'crystalthread', q: 400, traits: [] });
  assert.equal(G.deliverableCount(s, l1), 1, '二つ要るのでまだ足りない');
  s.inv.push({ uid: s.uid++, id: 'crystalthread', q: 360, traits: [] });
  assert.equal(G.deliverableCount(s, l1), 2);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('crystalthread'));
  const r = G.deliver(s, 'l1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(300 * rate));
  assert.equal(r.reward.gem, Math.round(15 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'l2', '次の依頼が出る');
});

test('連鎖の途中でお礼に月露がもらえる', () => {
  const s = G.newGame(); s.chapter = 7;
  for (const id of ['l1', 'l2']) s.requests.done[id] = true;
  const l3 = G.REQUESTS.find(r => r.id === 'l3');
  assert.equal(G.requestState(s, l3), 'open');
  s.inv.push({ uid: s.uid++, id: 'moonsalt', q: 500, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'moonsalt', q: 460, traits: [] });
  const r = G.deliver(s, 'l3');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.given.length, 2, '月露が2個もらえる');
  assert.ok(r.reward.given.every(it => it.id === 'moondew' && it.q === 150), '月露は品質150');
  assert.equal(r.next, null, '次の依頼は第9章からなので、第8章ではまだ出ない');
  s.chapter = 8;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'l4')), 'open', '第9章になると次の依頼が開く');
});

test('装備中の杖は納められない', () => {
  const s = G.newGame(); s.chapter = 8;
  for (const id of ['l1', 'l2', 'l3', 'l4', 'l5']) s.requests.done[id] = true;
  const l6 = G.REQUESTS.find(r => r.id === 'l6');
  const it = { uid: s.uid++, id: 'chimestaff', q: 800, traits: [] }; s.inv.push(it);
  assert.equal(G.deliverableCount(s, l6), 1);
  assert.ok(G.equip(s, it.uid), '杖を装備できる');
  assert.equal(G.deliverableCount(s, l6), 0, '装備中は納められない');
  assert.ok(G.equip(s, it.uid), '杖を外せる');
  assert.equal(G.deliverableCount(s, l6), 1);
});

test('連鎖の最後まで進めると次はない', () => {
  const s = G.newGame(); s.chapter = 8;
  for (const id of ['l1', 'l2', 'l3', 'l4', 'l5']) s.requests.done[id] = true;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'l6')), 'open');
  s.inv.push({ uid: s.uid++, id: 'chimestaff', q: 800, traits: [] });
  const rate = G.marketRate(s, G.marketCatOf('chimestaff')); // 納品で相場が下がるので、納める前に取る
  const last = G.deliver(s, 'l6');
  assert.ok(last.ok, last.why);
  assert.equal(last.reward.sp, Math.round(600 * rate));
  assert.equal(last.next, null, '連鎖の最後に次はない');
});

console.log(`test44_requests: ${n} tests passed`);
