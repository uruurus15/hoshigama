// tests/test45_requests.mjs — 赤火の山の竜飼いカガリの依頼の連鎖
// 山の素材でできた中間素材と、竜の訓練の品を求める6件の連鎖(m1〜m6)。第8章から開く。
// 要求品はすべて赤火の山(tier 7)の中間素材と品の心得レシピで、既存の12連鎖の品と重ならない。
// 灼熱の精髄は星見の連鎖 c4 で使われているため使わず、未使用の竜革・灼鉄・炎の核・霊木の油を使った。
// 5・6件目の灼熱弾・竜牙杭は第5章の看板の道具(陽鏡)ではなく、自動プレイは依頼を納めないため
// 自動プレイの道具選びと干渉しない。
// node tests/test45_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { SKILLS, START_RECIPES, CAPS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const chain = G.REQUESTS.filter(r => r.chain === 'fire');

test('新連鎖 fire は6件で、品はすべて山の中間素材・品の心得レシピ', () => {
  const c = G.REQUEST_CHAINS.find(c => c.id === 'fire');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'カガリ');
  assert.deepEqual(chain.map(r => r.id), ['m1', 'm2', 'm3', 'm4', 'm5', 'm6']);
  for (const r of chain) {
    const rec = RECIPES[r.item];
    assert.ok(rec, r.id + ' の品がない');
    assert.ok(['material', 'item'].includes(rec.kind), r.id + ' は中間素材・品ではない');
    assert.ok(!['key', 'explore'].includes(rec.kind), r.id + ' は物語の品');
    assert.ok(!r.item.startsWith('x_'), r.id + ' はひらめき品');
    assert.equal(rec.tier, 7, r.id + ' は赤火の山の品ではない(tier ' + rec.tier + ')');
    assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
    assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
  }
});

test('新連鎖の品は既存の12連鎖の品と重ならない', () => {
  // master・tempo は後の連鎖で、品を特性の切り口で再利用しているため「既存」から除く(灼熱弾を ab5、竜牙杭を af3・灼熱弾を af5 で再利用している)
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'fire' && r.chain !== 'master' && r.chain !== 'tempo').map(r => r.item));
  for (const r of chain) assert.ok(!old.has(r.item), r.id + ' の品 ' + r.item + ' は既存の連鎖と重なる');
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
  for (const id of ['suncharm', 'sunmirror', 'sunstaff']) assert.ok(!chain.some(r => r.item === id), '第5章の看板の品 ' + id + ' を要求している');
});

test('第7章までは出ず、第8章から開く', () => {
  const s = G.newGame();
  const m1 = G.REQUESTS.find(r => r.id === 'm1');
  assert.equal(G.requestState(s, m1), 'locked', '第1章ではまだ出ない');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 6;
  assert.equal(G.requestState(s, m1), 'locked', '第7章でもまだ出ない');
  assert.ok(!G.availableRequests(s).some(r => r.id === 'm1'));
  s.chapter = 7;
  assert.equal(G.requestState(s, m1), 'open', '第8章から開く');
});

test('竜飼いカガリの依頼は納品で報酬と次の依頼が出る', () => {
  const s = G.newGame(); s.chapter = 7;
  const m1 = G.REQUESTS.find(r => r.id === 'm1');
  assert.equal(G.deliver(s, 'm1').ok, false, '品がないと納められない');
  s.inv.push({ uid: s.uid++, id: 'drakeleather', q: 300, traits: [] }); // 品質が足りない
  assert.equal(G.deliverableCount(s, m1), 0);
  s.inv.push({ uid: s.uid++, id: 'drakeleather', q: 400, traits: [] });
  assert.equal(G.deliverableCount(s, m1), 1, '二つ要るのでまだ足りない');
  s.inv.push({ uid: s.uid++, id: 'drakeleather', q: 360, traits: [] });
  assert.equal(G.deliverableCount(s, m1), 2);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('drakeleather'));
  const r = G.deliver(s, 'm1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(300 * rate));
  assert.equal(r.reward.gem, Math.round(15 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'm2', '次の依頼が出る');
});

test('連鎖の途中でお礼に月露がもらえる', () => {
  const s = G.newGame(); s.chapter = 7;
  for (const id of ['m1', 'm2']) s.requests.done[id] = true;
  const m3 = G.REQUESTS.find(r => r.id === 'm3');
  assert.equal(G.requestState(s, m3), 'open');
  s.inv.push({ uid: s.uid++, id: 'firecore', q: 500, traits: [] });
  assert.equal(G.deliverableCount(s, m3), 1);
  const r = G.deliver(s, 'm3');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.given.length, 2, '月露が2個もらえる');
  assert.ok(r.reward.given.every(it => it.id === 'moondew' && it.q === 150), '月露は品質150');
  assert.equal(r.next, null, '次の依頼は第9章からなので、第8章ではまだ出ない');
  s.chapter = 8;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'm4')), 'open', '第9章になると次の依頼が開く');
});

test('連鎖の最後まで進めると次はない', () => {
  const s = G.newGame(); s.chapter = 8;
  for (const id of ['m1', 'm2', 'm3', 'm4', 'm5']) s.requests.done[id] = true;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'm6')), 'open');
  s.inv.push({ uid: s.uid++, id: 'dragonfang', q: 800, traits: [] });
  const rate = G.marketRate(s, G.marketCatOf('dragonfang')); // 納品で相場が下がるので、納める前に取る
  const last = G.deliver(s, 'm6');
  assert.ok(last.ok, last.why);
  assert.equal(last.reward.sp, Math.round(600 * rate));
  assert.equal(last.next, null, '連鎖の最後に次はない');
});

console.log(`test45_requests: ${n} tests passed`);
