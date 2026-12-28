// tests/test39_requests.mjs — 街道の護衛バルの依頼の連鎖
// 武器と防具を求める6件の連鎖(g1〜g6)。第8章から開く。
// 要求品はすべて weapon / armor の心得レシピで、既存の6連鎖の品と重ならない。
// node tests/test39_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { SKILLS, START_RECIPES, CAPS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const chain = G.REQUESTS.filter(r => r.chain === 'guard');

test('新連鎖 guard は6件で、品はすべて武器・防具の心得レシピ', () => {
  const c = G.REQUEST_CHAINS.find(c => c.id === 'guard');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'バル');
  assert.deepEqual(chain.map(r => r.id), ['g1', 'g2', 'g3', 'g4', 'g5', 'g6']);
  for (const r of chain) {
    const rec = RECIPES[r.item];
    assert.ok(rec, r.id + ' の品がない');
    assert.ok(['weapon', 'armor'].includes(rec.kind), r.id + ' は武器・防具ではない');
    assert.ok(!['key', 'explore'].includes(rec.kind), r.id + ' は物語の品');
    assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
    assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
  }
});

test('新連鎖の品は既存の6連鎖の品と重ならない', () => {
  // master・lore・seeker・tempo・detour は後の連鎖で、品を特性の切り口で再利用しているため「既存」から除く(竜角の杖を ab6、竜革の鎧を ad5、霜柱の杖を ae1・天の羽衣を ae5、霜の外套を af2・竜角の杖を af4、竜革の鎧を ag4 で再利用している)
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'guard' && r.chain !== 'master' && r.chain !== 'lore' && r.chain !== 'seeker' && r.chain !== 'tempo' && r.chain !== 'detour').map(r => r.item));
  for (const r of chain) assert.ok(!old.has(r.item), r.id + ' の品 ' + r.item + ' は既存の連鎖と重なる');
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
});

test('第7章までは出ず、第8章から開く', () => {
  const s = G.newGame();
  const g1 = G.REQUESTS.find(r => r.id === 'g1');
  assert.equal(G.requestState(s, g1), 'locked', '第1章ではまだ出ない');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 6;
  assert.equal(G.requestState(s, g1), 'locked', '第7章でもまだ出ない');
  assert.ok(!G.availableRequests(s).some(r => r.id === 'g1'));
  s.chapter = 7;
  assert.equal(G.requestState(s, g1), 'open', '第8章から開く');
});

test('街道の護衛バルの依頼は納品で報酬と次の依頼が出る', () => {
  const s = G.newGame(); s.chapter = 7;
  const g1 = G.REQUESTS.find(r => r.id === 'g1');
  assert.equal(G.deliver(s, 'g1').ok, false, '品がないと納められない');
  s.inv.push({ uid: s.uid++, id: 'froststaff', q: 300, traits: [] }); // 品質が足りない
  assert.equal(G.deliverableCount(s, g1), 0);
  s.inv.push({ uid: s.uid++, id: 'froststaff', q: 400, traits: [] });
  assert.equal(G.deliverableCount(s, g1), 1);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('froststaff'));
  const r = G.deliver(s, 'g1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(300 * rate));
  assert.equal(r.reward.gem, Math.round(15 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'g2', '次の依頼が出る');
});

test('装備中の杖・鎧は納められない', () => {
  const s = G.newGame(); s.chapter = 7;
  const g1 = G.REQUESTS.find(r => r.id === 'g1');
  const it = { uid: s.uid++, id: 'froststaff', q: 400, traits: [] }; s.inv.push(it);
  assert.equal(G.deliverableCount(s, g1), 1);
  assert.ok(G.equip(s, it.uid), '杖を装備できる');
  assert.equal(G.deliverableCount(s, g1), 0, '装備中は納められない');
  assert.ok(G.equip(s, it.uid), '杖を外せる');
  assert.equal(G.deliverableCount(s, g1), 1);
  const g2 = G.REQUESTS.find(r => r.id === 'g2');
  const coat = { uid: s.uid++, id: 'frostmantle', q: 450, traits: [] }; s.inv.push(coat);
  assert.ok(G.equip(s, coat.uid), '鎧を装備できる');
  assert.equal(G.deliverableCount(s, g2), 0, '装備中の鎧は納められない');
});

test('連鎖の最後まで進めると次はない', () => {
  const s = G.newGame(); s.chapter = 8;
  for (const id of ['g1', 'g2', 'g3', 'g4', 'g5']) s.requests.done[id] = true;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'g6')), 'open');
  s.inv.push({ uid: s.uid++, id: 'coat4', q: 800, traits: [] });
  const rate = G.marketRate(s, G.marketCatOf('coat4')); // 納品で相場が下がるので、納める前に取る
  const last = G.deliver(s, 'g6');
  assert.ok(last.ok, last.why);
  assert.equal(last.reward.sp, Math.round(600 * rate));
  assert.equal(last.next, null, '連鎖の最後に次はない');
});

console.log(`test39_requests: ${n} tests passed`);
