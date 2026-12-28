// tests/test43_requests.mjs — からくれ砂丘の隊商の頭ザムの依頼の連鎖
// 砂丘の素材でできた中間素材と、砂丘の品を求める6件の連鎖(k1〜k6)。第8章から開く。
// 要求品はすべてからくれ砂丘(tier 4)にまつわる中間素材と品の心得レシピで、既存の連鎖の品と重ならない。
// 6件目の砂嵐の瓶は第5章の看板の道具(陽鏡)ではなく、第8章の時点では自動プレイの wanted() の対象外
// (第8章の攻撃の道具は tier 7 の品々)なので、自動プレイの道具選びと干渉しない。
// node tests/test43_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { SKILLS, START_RECIPES, CAPS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const chain = G.REQUESTS.filter(r => r.chain === 'sand');

test('新連鎖 sand は6件で、品はすべて砂丘の中間素材・品の心得レシピ', () => {
  const c = G.REQUEST_CHAINS.find(c => c.id === 'sand');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'ザム');
  assert.deepEqual(chain.map(r => r.id), ['k1', 'k2', 'k3', 'k4', 'k5', 'k6']);
  for (const r of chain) {
    const rec = RECIPES[r.item];
    assert.ok(rec, r.id + ' の品がない');
    assert.ok(['material', 'item'].includes(rec.kind), r.id + ' は中間素材・品ではない');
    assert.ok(!['key', 'explore'].includes(rec.kind), r.id + ' は物語の品');
    assert.ok(!r.item.startsWith('x_'), r.id + ' はひらめき品');
    assert.equal(rec.tier, 4, r.id + ' はからくれ砂丘の品ではない(tier ' + rec.tier + ')');
    assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
    assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
  }
});

test('新連鎖の品は wreck 連鎖の再利用1種を除いて既存の連鎖の品と重ならない', () => {
  // seeker は後の連鎖で、品を特性の切り口で再利用しているため「既存」から除く(砂嵐の瓶を ae4 で再利用している)
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'sand' && r.chain !== 'seeker').map(r => r.item));
  // 乾き薬種だけは、朽ち船の入り江の漂着物集めシズクの連鎖(wreck)で再利用されている
  // (未使用の品27種に対して6連鎖×6件=36枠のため、9枠は再利用で補った仕様変更)。
  // 再利用されるのはこの1種だけで、ほかの品の重なりは許さない
  for (const r of chain) {
    if (!old.has(r.item)) continue;
    assert.ok(r.item === 'drybalm' && G.requestById('x5').item === 'drybalm', r.id + ' の品 ' + r.item + ' は既存の連鎖と重なる');
  }
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
  for (const id of ['suncharm', 'sunmirror', 'sunstaff']) assert.ok(!chain.some(r => r.item === id), '第5章の看板の品 ' + id + ' を要求している');
});

test('第7章までは出ず、第8章から開く', () => {
  const s = G.newGame();
  const k1 = G.REQUESTS.find(r => r.id === 'k1');
  assert.equal(G.requestState(s, k1), 'locked', '第1章ではまだ出ない');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 6;
  assert.equal(G.requestState(s, k1), 'locked', '第7章でもまだ出ない');
  assert.ok(!G.availableRequests(s).some(r => r.id === 'k1'));
  s.chapter = 7;
  assert.equal(G.requestState(s, k1), 'open', '第8章から開く');
});

test('隊商の頭ザムの依頼は納品で報酬と次の依頼が出る', () => {
  const s = G.newGame(); s.chapter = 7;
  const k1 = G.REQUESTS.find(r => r.id === 'k1');
  assert.equal(G.deliver(s, 'k1').ok, false, '品がないと納められない');
  s.inv.push({ uid: s.uid++, id: 'amberoil', q: 300, traits: [] }); // 品質が足りない
  assert.equal(G.deliverableCount(s, k1), 0);
  s.inv.push({ uid: s.uid++, id: 'amberoil', q: 400, traits: [] });
  assert.equal(G.deliverableCount(s, k1), 1, '二つ要るのでまだ足りない');
  s.inv.push({ uid: s.uid++, id: 'amberoil', q: 360, traits: [] });
  assert.equal(G.deliverableCount(s, k1), 2);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('amberoil'));
  const r = G.deliver(s, 'k1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(300 * rate));
  assert.equal(r.reward.gem, Math.round(15 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'k2', '次の依頼が出る');
});

test('連鎖の途中でお礼に月露がもらえる', () => {
  const s = G.newGame(); s.chapter = 7;
  for (const id of ['k1', 'k2']) s.requests.done[id] = true;
  const k3 = G.REQUESTS.find(r => r.id === 'k3');
  assert.equal(G.requestState(s, k3), 'open');
  s.inv.push({ uid: s.uid++, id: 'firesalt', q: 500, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'firesalt', q: 460, traits: [] });
  const r = G.deliver(s, 'k3');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.given.length, 2, '月露が2個もらえる');
  assert.ok(r.reward.given.every(it => it.id === 'moondew' && it.q === 150), '月露は品質150');
  assert.equal(r.next, null, '次の依頼は第9章からなので、第8章ではまだ出ない');
  s.chapter = 8;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'k4')), 'open', '第9章になると次の依頼が開く');
});

test('連鎖の最後まで進めると次はない', () => {
  const s = G.newGame(); s.chapter = 8;
  for (const id of ['k1', 'k2', 'k3', 'k4', 'k5']) s.requests.done[id] = true;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'k6')), 'open');
  s.inv.push({ uid: s.uid++, id: 'sandstorm', q: 800, traits: [] });
  const rate = G.marketRate(s, G.marketCatOf('sandstorm')); // 納品で相場が下がるので、納める前に取る
  const last = G.deliver(s, 'k6');
  assert.ok(last.ok, last.why);
  assert.equal(last.reward.sp, Math.round(600 * rate));
  assert.equal(last.next, null, '連鎖の最後に次はない');
});

console.log(`test43_requests: ${n} tests passed`);
