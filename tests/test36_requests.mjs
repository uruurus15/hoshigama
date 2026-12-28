// tests/test36_requests.mjs — バッチ36: 見習いの採取人カイの依頼の連鎖
// 探索の道具を求める6件の連鎖(f1〜f6)。第7章から開く。
// 要求品はすべて tool の心得レシピで、既存の5連鎖の品と重ならない。
// node tests/test36_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { SKILLS, START_RECIPES, CAPS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const chain = G.REQUESTS.filter(r => r.chain === 'tool');

test('新連鎖 tool は6件で、品はすべて探索の道具の心得レシピ', () => {
  const c = G.REQUEST_CHAINS.find(c => c.id === 'tool');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'カイ');
  assert.deepEqual(chain.map(r => r.id), ['f1', 'f2', 'f3', 'f4', 'f5', 'f6']);
  for (const r of chain) {
    const rec = RECIPES[r.item];
    assert.ok(rec, r.id + ' の品がない');
    assert.equal(rec.kind, 'tool', r.id + ' は探索の道具ではない');
    assert.ok(!['key', 'explore'].includes(rec.kind), r.id + ' は物語の品');
    assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
    assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
  }
});

test('新連鎖の品は既存の5連鎖の品と重ならない', () => {
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'tool').map(r => r.item));
  for (const r of chain) assert.ok(!old.has(r.item), r.id + ' の品 ' + r.item + ' は既存の連鎖と重なる');
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
});

test('第6章までは出ず、第7章から開く', () => {
  const s = G.newGame();
  const f1 = G.REQUESTS.find(r => r.id === 'f1');
  assert.equal(G.requestState(s, f1), 'locked', '第1章ではまだ出ない');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 5;
  assert.equal(G.requestState(s, f1), 'locked', '第6章でもまだ出ない');
  assert.ok(!G.availableRequests(s).some(r => r.id === 'f1'));
  s.chapter = 6;
  assert.equal(G.requestState(s, f1), 'open', '第7章から開く');
});

test('採取人カイの依頼は納品で報酬と次の依頼が出る', () => {
  const s = G.newGame(); s.chapter = 6;
  const f1 = G.REQUESTS.find(r => r.id === 'f1');
  assert.equal(G.deliver(s, 'f1').ok, false, '品がないと納められない');
  s.inv.push({ uid: s.uid++, id: 'axe2', q: 200, traits: [] }); // 品質が足りない
  assert.equal(G.deliverableCount(s, f1), 0);
  s.inv.push({ uid: s.uid++, id: 'axe2', q: 300, traits: [] });
  assert.equal(G.deliverableCount(s, f1), 1);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('axe2'));
  const r = G.deliver(s, 'f1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(300 * rate));
  assert.equal(r.reward.gem, Math.round(15 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'f2', '次の依頼が出る');
  assert.deepEqual(G.availableRequests(s).map(x => x.id), ['a1', 'b1', 'c1', 'e1', 'f2', 'p1', 'q1', 'r1', 's1', 't1', 'u1', 'v1', 'w1', 'x1', 'y1', 'z1', 'aa1', 'ab1', 'ad1', 'ae1', 'af1', 'ag1'], '第7章では他の連鎖の最初の依頼も開いている(鏡ヶ湖の漁師の最初の依頼も第3章から受付中。露の森の木こりの最初の依頼も第2章から受付中。風見の丘の狩人の最初の依頼も第2章から受付中。風見の丘の風車守の最初の依頼も第2章から受付中。灯らずの鉱山の坑夫の最初の依頼も第4章から受付中。アトリエの村の木工職人の最初の依頼も第2章から受付中。星降り草原の機織り職人の最初の依頼も第2章から受付中。化石の谷の化石掘りの最初の依頼も第2章から受付中。朽ち船の入り江の漂着物集めの最初の依頼も第3章から受付中。湯けむりの隠れ里の湯守の最初の依頼も第4章から受付中。地底の大樹の樹守の最初の依頼も第5章から受付中。特性の鑑定士の最初の依頼も第3章から受付中。特性の目利きの最初の依頼も第6章から受付中。特性の語り部の最初の依頼も第6章から受付中。特性の求道者の最初の依頼も第7章から受付中。手数の研究家コウの最初の依頼も第7章から受付中。寄り道の蒐集家シンの最初の依頼も第7章から受付中)');
});

test('装備中の道具は納められない', () => {
  const s = G.newGame(); s.chapter = 6;
  const f1 = G.REQUESTS.find(r => r.id === 'f1');
  const it = { uid: s.uid++, id: 'axe2', q: 300, traits: [] }; s.inv.push(it);
  assert.equal(G.deliverableCount(s, f1), 1);
  assert.ok(G.equip(s, it.uid), '道具を装備できる');
  assert.equal(G.deliverableCount(s, f1), 0, '装備中は納められない');
  assert.ok(G.equip(s, it.uid), '道具を外せる');
  assert.equal(G.deliverableCount(s, f1), 1);
});

test('連鎖の最後まで進めると次はない', () => {
  const s = G.newGame(); s.chapter = 8;
  for (const id of ['f1', 'f2', 'f3', 'f4', 'f5']) s.requests.done[id] = true;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'f6')), 'open');
  s.inv.push({ uid: s.uid++, id: 'sickle3', q: 700, traits: [] });
  const rate = G.marketRate(s, G.marketCatOf('sickle3')); // 納品で相場が下がるので、納める前に取る
  const last = G.deliver(s, 'f6');
  assert.ok(last.ok, last.why);
  assert.equal(last.reward.sp, Math.round(600 * rate));
  assert.equal(last.next, null, '連鎖の最後に次はない');
});

console.log(`test36_requests: ${n} tests passed`);
