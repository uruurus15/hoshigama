// tests/test77_requests.mjs — 新しい依頼主1人の連鎖(ae1〜ae6)
// 特性の求道者レイからの頼み。appraise・master・lore に続く第4の特性連鎖で、
// u 系の上位合成特性を求める6件の連鎖。依頼の定義の trait 欄(バッチ77)を
// そのまま使う。特定の特性を持つ品を納める6件の連鎖。
// 品は既存の連鎖の再利用で補う(薬草茶が mill と herb の2連鎖で使われている
// 前例と同じく、品の再利用は連鎖の切り口が別なら許されている)。特性の
// 切り口が別なので、同じ品でも別の頼みになる。連鎖の中では品も特性も重ならない。
// 章・品質・報酬の並びは第6章開始の master・lore 連鎖の手本を1章ずらしたもの
// (章 [6,6,7,7,8,8]、品質 400→850、SP 300→600・ジェム 15→40)。3件目に
// お礼に月露2個・品質150。u 系は第6章(ch 6)から解けるため、開始章は第7章。
// 特性は、その章までに現実に付けられるものだけを選んだ。実測の方法は、
// 環に入る素材の traitCands の和に fuse(章)を掛けて付けられる特性を求め、
// さらに tests/trait_check.mjs の検証器で、親の融合特性を付けた中間素材を
// 環に入れる2段階の経路まで実調合で確かめたもの。u 系のうち寄り道・周回
// 特性を親に要るもの(u07〜u09・u11〜u15)は使わず、基本特性だけを親に持つ
// u01・u02・u03・u04・u05・u06 の6種を使う。u05・u06 はバッチ81で
// 2段階の経路が確かめられたもの。u03 は第6章では2段階の経路が見つからず
// 第7章から付けられるため、3件目に置いた。実調合でのできあがり品質は
// q=999 の素材で作って froststaff 700・icelance 700・quake 777・
// sandstorm 677・starsteel 999・phoenix 894 で、要求する品質
// 400・450・550・650・750・850 をすべて満たす。実測のスクリプトと出力は
// ~/workspace/goals/goal-3/hidden_files/ の measure-traits-r27.mjs・
// traits-out-r27.txt・probe-r27.mjs・probe-out-r27.txt・
// probe-quality-r27.mjs・probe-quality-out-r27.txt。要求品はすべて
// 心得レシピで、key / explore 種とひらめき品は使わない。第5章の看板3品と
// 磨き硝子も使わない。特性付きの品は1個ずつ納める。開始章が第7章のため、
// tests/test36_requests.mjs と tests/test70_requests.mjs の受付中一覧の
// 期待値に ae1 が加わり、連鎖数の期待値も 30本から31本になる(仕様変更への
// 追従で、期待値を弱める変更ではない)。特性連鎖の品を再利用しているため、
// tests/test39_requests.mjs・test41_requests.mjs・test43_requests.mjs・
// test46_requests.mjs・test47_requests.mjs・test70_requests.mjs の
// 「既存」からも seeker を除く。
// node tests/test77_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { TRAITS, SKILLS, START_RECIPES, CAPS, MATERIALS, meets } from '../src/data.js';
import { checkTrait, makeWithTrait } from './trait_check.mjs';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const it = (uid, id, q, traits = []) => ({ uid, id, q, traits });

test('特性付きの依頼は、その特性を持つ品だけが納品の対象になる', () => {
  const s = G.newGame();
  const r = { item: 'froststaff', q: 30, n: 1, trait: 'u01' };
  assert.equal(G.deliverableCount(s, r), 0, '品がないと0');
  s.inv.push(it(s.uid++, 'froststaff', 400, [])); // 特性なし
  assert.equal(G.deliverableCount(s, r), 0, '特性なしの品は納められない');
  s.inv.push(it(s.uid++, 'froststaff', 400, ['f01'])); // 親の片方だけ
  assert.equal(G.deliverableCount(s, r), 0, '親の片方だけでは納められない');
  s.inv.push(it(s.uid++, 'froststaff', 400, ['u01']));
  assert.equal(G.deliverableCount(s, r), 1, '特性付きの品だけ数える');
});

test('上位の合成特性は、ちょうどその特性を持つ品だけが対象になる', () => {
  const s = G.newGame();
  const r = { item: 'quake', q: 30, n: 1, trait: 'u03' };
  s.inv.push(it(s.uid++, 'quake', 600, ['f14', 'f15'])); // 親だけではだめ
  assert.equal(G.deliverableCount(s, r), 0, '親の特性だけでは上位の合成特性にならない');
  s.inv.push(it(s.uid++, 'quake', 600, ['u03']));
  assert.equal(G.deliverableCount(s, r), 1);
});

const chain = G.REQUESTS.filter(r => r.chain === 'seeker');
const EXPECT = {
  ids: ['ae1', 'ae2', 'ae3', 'ae4', 'ae5', 'ae6'],
  items: ['froststaff', 'icelance', 'quake', 'sandstorm', 'starsteel', 'phoenix'],
  traits: ['u01', 'u02', 'u03', 'u04', 'u05', 'u06'],
  ch: [6, 6, 7, 7, 8, 8], q: [400, 450, 550, 650, 750, 850], n: [1, 1, 1, 1, 1, 1],
  sp: [300, 350, 400, 450, 500, 600], gem: [15, 18, 22, 25, 30, 40],
};

test('新しい連鎖 seeker は6件で、品・特性・章・品質・数・報酬が手本どおり', () => {
  // 連鎖は detour の追加で33本になった(第6の特性連鎖の追加。仕様変更への追従)
  assert.equal(G.REQUEST_CHAINS.length, 33, '連鎖は33本のはず');
  const c = G.REQUEST_CHAINS.find(x => x.id === 'seeker');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'レイ', '依頼主がちがう');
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
  for (const id of ['suncharm', 'sunmirror', 'sunstaff', 'lens']) assert.ok(!chain.some(r => r.item === id), 'seeker が ' + id + ' を要求している');
  // 3件目にお礼に月露2個・品質150
  assert.deepEqual(chain[2].reward.give, [['moondew', 2, 150]], '3件目のお礼がちがう');
  // 6件目にレシピの報酬はない(6件の連鎖の手本どおり)
  assert.ok(!chain[5].reward.recipe, '6件目にレシピの報酬がある');
  // 依頼の id は他の連鎖と重ならない(a〜z・aa・ab・ac・ad を使い切ったため ae1〜ae6)
  const ids = new Set(G.REQUESTS.map(r => r.id));
  assert.equal(ids.size, G.REQUESTS.length, '依頼の id が重なる');
});

test('連鎖の中では品も特性も重ならず、品の再利用は既存の連鎖の品だけ', () => {
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
  assert.equal(new Set(chain.map(r => r.trait)).size, 6, '連鎖の中で特性が重なる');
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'seeker').map(r => r.item));
  const reused = { froststaff: 'g1', icelance: 'i5', quake: 'o2', sandstorm: 'k6', starsteel: 'n3', phoenix: 'o1' };
  for (const r of chain) {
    assert.ok(old.has(r.item), r.id + ' の品 ' + r.item + ' は既存の連鎖の品ではない');
    assert.equal(G.requestById(reused[r.item]).item, r.item, r.item + ' のもとの依頼がちがう');
  }
});

test('第6章までは出ず、開始章から開く', () => {
  const s = G.newGame();
  assert.equal(G.requestState(s, G.requestById('ae1')), 'locked', 'ae1 が第1章で出ている');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 5;
  assert.equal(G.requestState(s, G.requestById('ae1')), 'locked', 'ae1 が第6章で出ている');
  s.chapter = 6;
  assert.equal(G.requestState(s, G.requestById('ae1')), 'open', 'ae1 が第7章で開かない');
  assert.equal(G.requestState(s, G.requestById('ae2')), 'wait', 'ae2 は第7章でも前の依頼が残れば出ない');
  s.chapter = 8;
  assert.equal(G.requestState(s, G.requestById('ae6')), 'wait', 'ae6 は第9章でも前の依頼が残れば出ない');
  // 第9章では新しい連鎖の最初の依頼も開いている
  assert.ok(G.availableRequests(s).some(r => r.id === 'ae1'), '第9章で ae1 が開かない');
});

test('特性付きの品で納品でき、特性なしの品では納品できない', () => {
  const s = G.newGame(); s.chapter = 6;
  const ae1 = G.requestById('ae1');
  assert.equal(G.deliver(s, 'ae1').ok, false, '品がないと納められない');
  s.inv.push(it(s.uid++, 'froststaff', 400, [])); // 品質は足りるが特性なし
  assert.equal(G.deliverableCount(s, ae1), 0, '特性なしの品は数に入らない');
  assert.equal(G.deliver(s, 'ae1').ok, false, '特性なしの品では納められない');
  s.inv.push(it(s.uid++, 'froststaff', 400, ['u01']));
  assert.equal(G.deliverableCount(s, ae1), 1);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('froststaff'));
  const r = G.deliver(s, 'ae1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(300 * rate));
  assert.equal(r.reward.gem, Math.round(15 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'ae2', '次の依頼が出る');
  assert.ok(s.inv.some(i => i.id === 'froststaff' && i.traits.length === 0), '特性なしの品は残る');
});

test('上位の合成特性の依頼は、親の特性だけでは納められない', () => {
  const s = G.newGame(); s.chapter = 7;
  for (const id of ['ae1', 'ae2']) s.requests.done[id] = true;
  const ae3 = G.requestById('ae3');
  assert.equal(G.requestState(s, ae3), 'open');
  s.inv.push(it(s.uid++, 'quake', 600, ['f14', 'f15'])); // 親だけ
  assert.equal(G.deliverableCount(s, ae3), 0, '親の特性だけではだめ');
  assert.equal(G.deliver(s, 'ae3').ok, false, '親の特性だけでは納められない');
  s.inv.push(it(s.uid++, 'quake', 600, ['u03']));
  const r = G.deliver(s, 'ae3');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.given.length, 2, '月露が2個もらえる');
  assert.ok(r.reward.given.every(x => x.id === 'moondew' && x.q === 150), '月露は品質150');
  assert.equal(r.next?.id, 'ae4', '次の依頼が出る');
});

test('連鎖の最後まで納めると次はない', () => {
  const s = G.newGame(); s.chapter = 8;
  for (const id of ['ae1', 'ae2', 'ae3', 'ae4', 'ae5']) s.requests.done[id] = true;
  const ae6 = G.requestById('ae6');
  assert.equal(G.requestState(s, ae6), 'open');
  s.inv.push(it(s.uid++, 'phoenix', 900, ['u06']));
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('phoenix'));
  const r = G.deliver(s, 'ae6');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(600 * rate));
  assert.equal(r.reward.gem, Math.round(40 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next, null, '連鎖の最後に次はない');
});

// ---- 実調合で特性が付くこと: 依頼の章までに、求める特性を品に付けられる ----
// u 系の親は融合特性どうしなので、親の特性を付けた中間素材を環に入れる
// 2段階の経路が要る。tests/trait_check.mjs の検証器が、第1段階で中間素材に
// 融合特性を付けて実際に作り、第2段階でその中間素材を最終品の環に入れて
// evaluate で確かめる。寄り道特性・周回特性は使わない。
// 合成特性の親をたどり、基本特性だけから作れるか
const basicOnly = (id, seen = new Set()) => {
  if (seen.has(id)) return false;
  seen.add(id);
  if (/^[a-z]+[1-3]$/.test(id)) return true;
  const t = TRAITS[id];
  if (!t || !t.from) return false;
  return t.from.every(p => basicOnly(p, new Set(seen)));
};

test('求める特性は、その章までの調合で実際に付けられる', () => {
  for (const r of chain) {
    // 上位の合成特性はその章までに解けていること
    assert.ok((TRAITS[r.trait].ch ?? 0) <= r.ch, r.id + ' の特性 ' + r.trait + ' は第' + (r.ch + 1) + '章までに解けない');
    // 親はすべて融合特性で、その親は基本特性だけから作れる(寄り道・周回特性は要らない)
    const parents = TRAITS[r.trait].from || [];
    assert.equal(parents.length, 2, r.id + ' の特性 ' + r.trait + ' の親が2人ではない');
    for (const p of parents) {
      assert.ok(TRAITS[p]?.from, r.id + ' の親 ' + p + ' は融合特性ではない');
      assert.ok(basicOnly(p), r.id + ' の親 ' + p + ' は基本特性だけから作れない');
    }
    const checked = checkTrait(r.item, r.trait, r.ch);
    assert.ok(checked, r.id + ' の ' + r.trait + ' を付ける経路が見つからない');
    assert.ok(checked.ok, r.id + ' の特性 ' + r.trait + ' が調合の候補に出ない: ' + checked.evaluate.pool.join(','));
    assert.ok(checked.evaluate.traits.includes(r.trait), r.id + ' の特性 ' + r.trait + ' が選べない');
    assert.ok(checked.evaluate.slots >= 1, r.id + ' の特性の枠がない');
  }
});

test('u03 は第6章では付けられず、第7章から付けられる', () => {
  // u03 の親 f14・f15 は第6章の素材で付けられるが、2段階の経路では
  // 第6章の環に親を運ぶ中間素材がそろわない。実測で第6章は0品、第7章は117品
  assert.ok(!checkTrait('quake', 'u03', 6)?.ok, 'u03 が第6章で付いてしまう');
  assert.ok(checkTrait('quake', 'u03', 7)?.ok, 'u03 が第7章で付かない');
});

test('特性付きの品は、実際に作ったものとして納められる', () => {
  // 調合で作った品(makeItem)にも特性が付き、そのまま納品できる。
  // できあがりの品質は、q=999 の素材で作ったときの実測値
  // (froststaff 700・icelance 700・quake 777・sandstorm 677・
  // starsteel 999・phoenix 894)が要求する品質を満たす。
  const s = G.newGame();
  for (const r of chain) {
    s.chapter = r.ch;
    const made = makeWithTrait(r.item, r.trait, r.ch, 999, CAPS[r.ch]);
    assert.ok(made?.made, r.id + ' の ' + r.item + ' が作れない');
    assert.ok(made.made.traits.includes(r.trait), r.id + ' の作った品に特性 ' + r.trait + ' が付かない');
    assert.ok(made.made.q >= r.q, r.id + ' の作った品の品質が足りない: ' + made.made.q + ' < ' + r.q);
    made.made.uid = s.uid++;
    s.inv.push(made.made);
    assert.equal(G.deliverableCount(s, G.requestById(r.id)), 1, r.id + ' の作った特性付きの品が納められない');
    const res = G.deliver(s, r.id);
    assert.ok(res.ok, r.id + ' の作った特性付きの品が納められない: ' + res.why);
  }
  // 連鎖の最後まで納めたので次はない
  assert.equal(G.deliver(s, 'ae6').ok, false, '終えた連鎖がもう一度納められる');
});

console.log(`test77_requests: ${n} tests passed`);
