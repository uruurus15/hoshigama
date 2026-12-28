// tests/test41_requests.mjs — 白雪の峰の山小屋の主人ユキの依頼の連鎖
// 峰の素材でできた中間素材と、峰の品を求める6件の連鎖(i1〜i6)。第8章から開く。
// 要求品はすべて白雪の峰(tier 6)にまつわる中間素材と品の心得レシピで、既存の8連鎖の品と重ならない。
// node tests/test41_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { SKILLS, START_RECIPES, CAPS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const chain = G.REQUESTS.filter(r => r.chain === 'snow');

test('新連鎖 snow は6件で、品はすべて峰の中間素材・品の心得レシピ', () => {
  const c = G.REQUEST_CHAINS.find(c => c.id === 'snow');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'ユキ');
  assert.deepEqual(chain.map(r => r.id), ['i1', 'i2', 'i3', 'i4', 'i5', 'i6']);
  for (const r of chain) {
    const rec = RECIPES[r.item];
    assert.ok(rec, r.id + ' の品がない');
    assert.ok(['material', 'item'].includes(rec.kind), r.id + ' は中間素材・品ではない');
    assert.ok(!['key', 'explore'].includes(rec.kind), r.id + ' は物語の品');
    assert.ok(!r.item.startsWith('x_'), r.id + ' はひらめき品');
    assert.notEqual(r.item, 'rakestaff', r.id + ' は心得で覚えられない品');
    assert.equal(rec.tier, 6, r.id + ' は白雪の峰の品ではない(tier ' + rec.tier + ')');
    assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
    assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
  }
});

test('新連鎖の品は root 連鎖の再利用2種を除いて既存の連鎖の品と重ならない', () => {
  // seeker・tempo・detour は後の連鎖で、品を特性の切り口で再利用しているため「既存」から除く(氷槍を ae2、吹雪の箱を af1、霜鍛え鋼を ag2 で再利用している)
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'snow' && r.chain !== 'seeker' && r.chain !== 'tempo' && r.chain !== 'detour').map(r => r.item));
  // 氷の核と虹焼き石だけは、地底の大樹の樹守ネムの連鎖(root)で再利用されている
  // (未使用の品27種に対して6連鎖×6件=36枠のため、9枠は再利用で補った仕様変更)。
  // 再利用されるのはこの2種だけで、ほかの品の重なりは許さない
  const reused = { icecore: 'z6', rainbowbrick: 'z5' };
  for (const r of chain) {
    if (!old.has(r.item)) continue;
    assert.ok(reused[r.item] && G.requestById(reused[r.item]).item === r.item, r.id + ' の品 ' + r.item + ' は既存の連鎖と重なる');
  }
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
});

test('第7章までは出ず、第8章から開く', () => {
  const s = G.newGame();
  const i1 = G.REQUESTS.find(r => r.id === 'i1');
  assert.equal(G.requestState(s, i1), 'locked', '第1章ではまだ出ない');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 6;
  assert.equal(G.requestState(s, i1), 'locked', '第7章でもまだ出ない');
  assert.ok(!G.availableRequests(s).some(r => r.id === 'i1'));
  s.chapter = 7;
  assert.equal(G.requestState(s, i1), 'open', '第8章から開く');
});

test('山小屋の主人ユキの依頼は納品で報酬と次の依頼が出る', () => {
  const s = G.newGame(); s.chapter = 7;
  const i1 = G.REQUESTS.find(r => r.id === 'i1');
  assert.equal(G.deliver(s, 'i1').ok, false, '品がないと納められない');
  s.inv.push({ uid: s.uid++, id: 'snowsteel', q: 300, traits: [] }); // 品質が足りない
  assert.equal(G.deliverableCount(s, i1), 0);
  s.inv.push({ uid: s.uid++, id: 'snowsteel', q: 400, traits: [] });
  assert.equal(G.deliverableCount(s, i1), 1, '二つ要るのでまだ足りない');
  s.inv.push({ uid: s.uid++, id: 'snowsteel', q: 360, traits: [] });
  assert.equal(G.deliverableCount(s, i1), 2);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('snowsteel'));
  const r = G.deliver(s, 'i1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(300 * rate));
  assert.equal(r.reward.gem, Math.round(15 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'i2', '次の依頼が出る');
});

test('連鎖の途中でお礼に月露がもらえる', () => {
  const s = G.newGame(); s.chapter = 7;
  for (const id of ['i1', 'i2']) s.requests.done[id] = true;
  const i3 = G.REQUESTS.find(r => r.id === 'i3');
  assert.equal(G.requestState(s, i3), 'open');
  s.inv.push({ uid: s.uid++, id: 'icecore', q: 500, traits: [] });
  const r = G.deliver(s, 'i3');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.given.length, 2, '月露が2個もらえる');
  assert.ok(r.reward.given.every(it => it.id === 'moondew' && it.q === 150), '月露は品質150');
  assert.equal(r.next, null, '次の依頼は第9章からなので、第8章ではまだ出ない');
  s.chapter = 8;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'i4')), 'open', '第9章になると次の依頼が開く');
});

test('連鎖の最後まで進めると次はない', () => {
  const s = G.newGame(); s.chapter = 8;
  for (const id of ['i1', 'i2', 'i3', 'i4', 'i5']) s.requests.done[id] = true;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'i6')), 'open');
  s.inv.push({ uid: s.uid++, id: 'blizzard', q: 800, traits: [] });
  const rate = G.marketRate(s, G.marketCatOf('blizzard')); // 納品で相場が下がるので、納める前に取る
  const last = G.deliver(s, 'i6');
  assert.ok(last.ok, last.why);
  assert.equal(last.reward.sp, Math.round(600 * rate));
  assert.equal(last.next, null, '連鎖の最後に次はない');
});

console.log(`test41_requests: ${n} tests passed`);
