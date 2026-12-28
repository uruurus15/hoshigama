// tests/test40_requests.mjs — 天気読みソラの依頼の連鎖
// 雨・霧・星降りの日に役立つ品を求める6件の連鎖(h1〜h6)。第8章から開く。
// 天候そのものを条件にはせず、品の選び方と文言で天候をテーマにする。
// 要求品はすべて item の心得レシピで、既存の7連鎖の品と重ならない。
// node tests/test40_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { SKILLS, START_RECIPES, CAPS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const chain = G.REQUESTS.filter(r => r.chain === 'weather');

test('新連鎖 weather は6件で、品はすべて天候にまつわる品の心得レシピ', () => {
  const c = G.REQUEST_CHAINS.find(c => c.id === 'weather');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'ソラ');
  assert.deepEqual(chain.map(r => r.id), ['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
  for (const r of chain) {
    const rec = RECIPES[r.item];
    assert.ok(rec, r.id + ' の品がない');
    assert.equal(rec.kind, 'item', r.id + ' は道具の品ではない');
    assert.ok(!['key', 'explore'].includes(rec.kind), r.id + ' は物語の品');
    assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
    assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
  }
});

test('新連鎖の品は既存の7連鎖の品と重ならない', () => {
  // detour は後の連鎖で、品を特性の切り口で再利用しているため「既存」から除く(雪崩筒を ag1、星くず大花火を ag5 で再利用している)
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'weather' && r.chain !== 'detour').map(r => r.item));
  for (const r of chain) assert.ok(!old.has(r.item), r.id + ' の品 ' + r.item + ' は既存の連鎖と重なる');
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
});

test('第7章までは出ず、第8章から開く', () => {
  const s = G.newGame();
  const h1 = G.REQUESTS.find(r => r.id === 'h1');
  assert.equal(G.requestState(s, h1), 'locked', '第1章ではまだ出ない');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 6;
  assert.equal(G.requestState(s, h1), 'locked', '第7章でもまだ出ない');
  assert.ok(!G.availableRequests(s).some(r => r.id === 'h1'));
  s.chapter = 7;
  assert.equal(G.requestState(s, h1), 'open', '第8章から開く');
});

test('天気読みソラの依頼は納品で報酬と次の依頼が出る', () => {
  const s = G.newGame(); s.chapter = 7;
  const h1 = G.REQUESTS.find(r => r.id === 'h1');
  assert.equal(G.deliver(s, 'h1').ok, false, '品がないと納められない');
  s.inv.push({ uid: s.uid++, id: 'tidebomb', q: 300, traits: [] }); // 品質が足りない
  assert.equal(G.deliverableCount(s, h1), 0);
  s.inv.push({ uid: s.uid++, id: 'tidebomb', q: 400, traits: [] });
  assert.equal(G.deliverableCount(s, h1), 1);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('tidebomb'));
  const r = G.deliver(s, 'h1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(300 * rate));
  assert.equal(r.reward.gem, Math.round(15 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'h2', '次の依頼が出る');
});

test('使用中の品は納められない', () => {
  const s = G.newGame(); s.chapter = 7;
  const h1 = G.REQUESTS.find(r => r.id === 'h1');
  const it = { uid: s.uid++, id: 'tidebomb', q: 400, traits: [] }; s.inv.push(it);
  assert.equal(G.deliverableCount(s, h1), 1);
  assert.ok(G.equip(s, it.uid), '道具をポーチに入れられる');
  assert.equal(G.deliverableCount(s, h1), 0, '使用中は納められない');
  assert.ok(G.equip(s, it.uid), '道具をポーチから外せる');
  assert.equal(G.deliverableCount(s, h1), 1);
});

test('連鎖の最後まで進めると次はない', () => {
  const s = G.newGame(); s.chapter = 8;
  for (const id of ['h1', 'h2', 'h3', 'h4', 'h5']) s.requests.done[id] = true;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'h6')), 'open');
  s.inv.push({ uid: s.uid++, id: 'nova', q: 800, traits: [] });
  const rate = G.marketRate(s, G.marketCatOf('nova')); // 納品で相場が下がるので、納める前に取る
  const last = G.deliver(s, 'h6');
  assert.ok(last.ok, last.why);
  assert.equal(last.reward.sp, Math.round(600 * rate));
  assert.equal(last.next, null, '連鎖の最後に次はない');
});

console.log(`test40_requests: ${n} tests passed`);
