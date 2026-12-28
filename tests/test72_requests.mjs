// tests/test72_requests.mjs — 新しい依頼主1人の連鎖(aa1〜aa6)
// 特性の鑑定士リンからの頼み。特定の特性を持つ品を納める6件の連鎖。
// 依頼の定義に trait 欄を足し、納品時に渡した品がその特性を持っていることを
// 確かめる。特性を持たない品は納品の対象外(お気に入り・使用中と同じ流儀)。
// 未使用の心得レシピ品は使い切ったため、品は既存の連鎖の再利用で補う
// (薬草茶が mill と herb の2連鎖で使われている前例と同じく、品の再利用は
// 連鎖の切り口が別なら許されている)。特性の切り口が別なので、同じ品でも
// 別の頼みになる。連鎖の中では品も特性も重ならない。
// 章・品質・報酬の並びは lake 連鎖の手本どおり(章 [2,2,3,3,4,4]、
// 品質 100→350、SP 100→350・ジェム 5→20)。3件目にお礼に月露2個・品質150。
// 特性は、その章までに現実に付けられるものだけを選んだ(実測の方法は、
// 環に入る素材の traitCands の和に fuse(章)を掛けて付けられる特性を求め、
// さらに親の特性を環に入れる具体的な経路まで確かめたもの。
// 採取で付く基本特性か、その章までに解ける合成特性に限る)。
// 要求品はすべて心得レシピで、key / explore 種とひらめき品は使わない。
// 第5章の看板3品と磨き硝子も使わない。特性付きの品は1個ずつ納める。
// 開始章が第3章のため、tests/test.mjs と tests/test36_requests.mjs と
// tests/test70_requests.mjs の受付中一覧の期待値に aa1 が加わる
// (仕様変更への追従で、期待値を弱める変更ではない)。
// node tests/test72_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { TRAITS, SKILLS, START_RECIPES, CAPS } from '../src/data.js';
import { checkTrait, makeWithTrait } from './trait_check.mjs';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const it = (uid, id, q, traits = []) => ({ uid, id, q, traits });

test('特性付きの依頼は、その特性を持つ品だけが納品の対象になる', () => {
  const s = G.newGame();
  const r = { item: 'salve', q: 30, n: 1, trait: 'c1' };
  assert.equal(G.deliverableCount(s, r), 0, '品がないと0');
  s.inv.push(it(s.uid++, 'salve', 100, [])); // 特性なし
  assert.equal(G.deliverableCount(s, r), 0, '特性なしの品は納められない');
  s.inv.push(it(s.uid++, 'salve', 100, ['q1'])); // 別の特性
  assert.equal(G.deliverableCount(s, r), 0, '別の特性の品は納められない');
  s.inv.push(it(s.uid++, 'salve', 100, ['c1']));
  assert.equal(G.deliverableCount(s, r), 1, '特性付きの品だけ数える');
});

test('基本の特性は、同じ系統の上の段階でもよい', () => {
  const s = G.newGame();
  const r = { item: 'salve', q: 30, n: 1, trait: 'q1' };
  s.inv.push(it(s.uid++, 'salve', 100, ['q2'])); // 極上は上質の上の段階
  assert.equal(G.deliverableCount(s, r), 1, '上の段階の特性でもよい');
  const s2 = G.newGame();
  s2.inv.push(it(s2.uid++, 'salve', 100, ['q1']));
  assert.equal(G.deliverableCount(s2, { item: 'salve', q: 30, n: 1, trait: 'q2' }), 0, '下の段階ではだめ');
});

test('合成特性は、ちょうどその特性を持つ品だけが対象になる', () => {
  const s = G.newGame();
  const r = { item: 'staff1', q: 30, n: 1, trait: 'f01' };
  s.inv.push(it(s.uid++, 'staff1', 200, ['p1', 'd1'])); // 親だけではだめ
  assert.equal(G.deliverableCount(s, r), 0, '親の特性だけでは合成特性にならない');
  s.inv.push(it(s.uid++, 'staff1', 200, ['f01']));
  assert.equal(G.deliverableCount(s, r), 1);
});

test('特性なしの依頼は、これまでどおり特性のない品も納められる', () => {
  const s = G.newGame();
  const r = { item: 'salve', q: 30, n: 1 };
  s.inv.push(it(s.uid++, 'salve', 100, []));
  s.inv.push(it(s.uid++, 'salve', 100, ['c1']));
  assert.equal(G.deliverableCount(s, r), 2, 'trait 欄のない依頼は特性を問わない');
  assert.ok(TRAITS.c1, '特性 c1 がある');
});

const chain = G.REQUESTS.filter(r => r.chain === 'appraise');
const EXPECT = {
  ids: ['aa1', 'aa2', 'aa3', 'aa4', 'aa5', 'aa6'],
  items: ['salve', 'bomb', 'staff1', 'apron', 'magnet', 'ingot'],
  traits: ['c1', 'b1', 'f01', 'f02', 'f23', 'f09'],
  ch: [2, 2, 3, 3, 4, 4], q: [100, 150, 200, 250, 300, 350], n: [1, 1, 1, 1, 1, 1],
  sp: [100, 140, 180, 230, 280, 350], gem: [5, 8, 10, 13, 16, 20],
};

test('新しい連鎖 appraise は6件で、品・特性・章・品質・数・報酬が手本どおり', () => {
  // 連鎖は detour の追加で33本になった(第6の特性連鎖の追加。仕様変更への追従)
  assert.equal(G.REQUEST_CHAINS.length, 33, '連鎖は33本のはず');
  const c = G.REQUEST_CHAINS.find(x => x.id === 'appraise');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'リン', '依頼主がちがう');
  assert.deepEqual(chain.map(r => r.id), EXPECT.ids, '依頼の並びがちがう');
  assert.deepEqual(chain.map(r => r.item), EXPECT.items, '品がちがう');
  assert.deepEqual(chain.map(r => r.trait), EXPECT.traits, '特性がちがう');
  assert.deepEqual(chain.map(r => r.ch), EXPECT.ch, '章がちがう');
  assert.deepEqual(chain.map(r => r.q), EXPECT.q, '品質がちがう');
  assert.deepEqual(chain.map(r => r.n), EXPECT.n, '数がちがう');
  assert.deepEqual(chain.map(r => r.reward.sp), EXPECT.sp, 'SP がちがう');
  assert.deepEqual(chain.map(r => r.reward.gem), EXPECT.gem, 'ジェムがちがう');
  for (const r of chain) {
    const rec = RECIPES[r.item];
    assert.ok(rec, r.id + ' の品がない');
    assert.ok(!['key', 'explore'].includes(rec.kind), r.id + ' は物語の品');
    assert.ok(!rec.spark, r.id + ' はひらめき品');
    assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
    assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
    assert.ok(TRAITS[r.trait], r.id + ' の特性がない');
  }
  // 第5章の看板3品と磨き硝子を使っていない
  for (const id of ['suncharm', 'sunmirror', 'sunstaff', 'lens']) assert.ok(!chain.some(r => r.item === id), 'appraise が ' + id + ' を要求している');
  // 3件目にお礼に月露2個・品質150
  assert.deepEqual(chain[2].reward.give, [['moondew', 2, 150]], '3件目のお礼がちがう');
  // 6件目にレシピの報酬はない(6件の連鎖の手本どおり)
  assert.ok(!chain[5].reward.recipe, '6件目にレシピの報酬がある');
  // 依頼の id は他の連鎖と重ならない(a〜z を使い切ったため aa1〜aa6)
  const ids = new Set(G.REQUESTS.map(r => r.id));
  assert.equal(ids.size, G.REQUESTS.length, '依頼の id が重なる');
});

test('連鎖の中では品も特性も重ならず、品の再利用は既存の連鎖の品だけ', () => {
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
  assert.equal(new Set(chain.map(r => r.trait)).size, 6, '連鎖の中で特性が重なる');
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'appraise').map(r => r.item));
  const reused = { salve: 'a1', bomb: 'r1', staff1: 'u2', apron: 'v1', magnet: 'w6', ingot: 'b3' };
  for (const r of chain) {
    assert.ok(old.has(r.item), r.id + ' の品 ' + r.item + ' は既存の連鎖の品ではない');
    assert.equal(G.requestById(reused[r.item]).item, r.item, r.item + ' のもとの依頼がちがう');
  }
});

test('第2章までは出ず、開始章から開く', () => {
  const s = G.newGame();
  assert.equal(G.requestState(s, G.requestById('aa1')), 'locked', 'aa1 が第1章で出ている');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 1;
  assert.equal(G.requestState(s, G.requestById('aa1')), 'locked', 'aa1 が第2章で出ている');
  s.chapter = 2;
  assert.equal(G.requestState(s, G.requestById('aa1')), 'open', 'aa1 が第3章で開かない');
  assert.equal(G.requestState(s, G.requestById('aa2')), 'wait', 'aa2 は第3章でも前の依頼が残れば出ない');
  s.chapter = 4;
  assert.equal(G.requestState(s, G.requestById('aa6')), 'wait', 'aa6 は第5章でも前の依頼が残れば出ない');
  // 第5章では新しい連鎖の最初の依頼も開いている
  assert.ok(G.availableRequests(s).some(r => r.id === 'aa1'), '第5章で aa1 が開かない');
});

test('特性付きの品で納品でき、特性なしの品では納品できない', () => {
  const s = G.newGame(); s.chapter = 2;
  const aa1 = G.requestById('aa1');
  assert.equal(G.deliver(s, 'aa1').ok, false, '品がないと納められない');
  s.inv.push(it(s.uid++, 'salve', 150, [])); // 品質は足りるが特性なし
  assert.equal(G.deliverableCount(s, aa1), 0, '特性なしの品は数に入らない');
  assert.equal(G.deliver(s, 'aa1').ok, false, '特性なしの品では納められない');
  s.inv.push(it(s.uid++, 'salve', 120, ['c1']));
  assert.equal(G.deliverableCount(s, aa1), 1);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('salve'));
  const r = G.deliver(s, 'aa1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(100 * rate));
  assert.equal(r.reward.gem, Math.round(5 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'aa2', '次の依頼が出る');
  assert.ok(s.inv.some(i => i.id === 'salve' && i.traits.length === 0), '特性なしの品は残る');
});

test('合成特性の依頼は、親の特性だけでは納められない', () => {
  const s = G.newGame(); s.chapter = 3;
  for (const id of ['aa1', 'aa2']) s.requests.done[id] = true;
  const aa3 = G.requestById('aa3');
  assert.equal(G.requestState(s, aa3), 'open');
  s.inv.push(it(s.uid++, 'staff1', 250, ['p1', 'd1'])); // 親だけ
  assert.equal(G.deliverableCount(s, aa3), 0, '親の特性だけではだめ');
  assert.equal(G.deliver(s, 'aa3').ok, false, '親の特性だけでは納められない');
  s.inv.push(it(s.uid++, 'staff1', 250, ['f01']));
  const r = G.deliver(s, 'aa3');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.given.length, 2, '月露が2個もらえる');
  assert.ok(r.reward.given.every(x => x.id === 'moondew' && x.q === 150), '月露は品質150');
  assert.equal(r.next?.id, 'aa4', '次の依頼が出る');
});

test('連鎖の最後まで納めると次はない', () => {
  const s = G.newGame(); s.chapter = 4;
  for (const id of ['aa1', 'aa2', 'aa3', 'aa4', 'aa5']) s.requests.done[id] = true;
  const aa6 = G.requestById('aa6');
  assert.equal(G.requestState(s, aa6), 'open');
  s.inv.push(it(s.uid++, 'ingot', 400, ['f09']));
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('ingot'));
  const r = G.deliver(s, 'aa6');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(350 * rate));
  assert.equal(r.reward.gem, Math.round(20 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next, null, '連鎖の最後に次はない');
});

// ---- 実調合で特性が付くこと: 依頼の章までに、求める特性を品に付けられる ----
// 経路の検証は tests/trait_check.mjs の共有ヘルパー(checkTrait・makeWithTrait)に
// 寄せた。環に入る素材(特性が traitCands にあるもの)か、その素材を環に入れられる
// 中間素材を経由して、親の特性を投入する。合成特性は二つの親がそろうと
// fuse で生まれる。寄り道特性・周回特性は使わない。基本特性の運び手に
// 中間素材を使う場合は、ヘルパーが実際に作って確かめる fallback を使う。
test('求める特性は、その章までの調合で実際に付けられる', () => {
  for (const r of chain) {
    // 合成特性はその章までに解けていること。基本特性に解禁の章はない
    assert.ok((TRAITS[r.trait].ch ?? 0) <= r.ch, r.id + ' の特性 ' + r.trait + ' は第' + (r.ch + 1) + '章までに解けない');
    // 親はすべて採取で付く基本特性(寄り道・周回特性は要らない)
    const parents = TRAITS[r.trait].from || [r.trait];
    for (const p of parents) assert.match(p, /^[a-z]+[1-3]$/, r.id + ' の親 ' + p + ' は基本特性ではない');
    const checked = checkTrait(r.item, r.trait, r.ch, 100, 999);
    assert.ok(checked?.ok, r.id + ' の調合ができない: ' + JSON.stringify(checked?.placements.map(p => p.ring + ':' + p.item.id)));
    assert.ok(checked.evaluate.pool.includes(r.trait), r.id + ' の特性 ' + r.trait + ' が調合の候補に出ない: ' + checked.evaluate.pool.join(','));
    assert.ok(checked.evaluate.traits.includes(r.trait), r.id + ' の特性 ' + r.trait + ' が選べない');
    assert.ok(checked.evaluate.slots >= 1, r.id + ' の特性の枠がない');
  }
});

test('特性付きの品は、実際に作ったものとして納められる', () => {
  // 調合で作った品(makeItem)にも特性が付き、そのまま納品できる
  const s = G.newGame(); s.chapter = 3;
  for (const id of ['aa1', 'aa2']) s.requests.done[id] = true;
  const made = makeWithTrait('staff1', 'f01', 3, 300, 999);
  assert.ok(made, '杖に f01 が付けられない');
  assert.ok(made.made.traits.includes('f01'), '作った杖に特性が付かない');
  assert.ok(made.made.q >= 200, '作った杖の品質が足りない: ' + made.made.q);
  made.made.uid = s.uid++;
  s.inv.push(made.made);
  assert.equal(G.deliverableCount(s, G.requestById('aa3')), 1, '作った特性付きの杖が納められない');
  assert.ok(G.deliver(s, 'aa3').ok, '作った特性付きの杖が納められない');
});

console.log(`test72_requests: ${n} tests passed`);
