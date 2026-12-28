// tests/test74_requests.mjs — 新しい依頼主1人の連鎖(ab1〜ab6)
// 特性の目利きゲンからの頼み。appraise に続く第2の特性連鎖で、依頼の定義の
// trait 欄(バッチ77)をそのまま使う。特定の特性を持つ品を納める6件の連鎖。
// 品は既存の連鎖の再利用で補う(薬草茶が mill と herb の2連鎖で使われている
// 前例と同じく、品の再利用は連鎖の切り口が別なら許されている)。特性の
// 切り口が別なので、同じ品でも別の頼みになる。連鎖の中では品も特性も重ならない。
// 章・品質・報酬の並びは第8章開始の guard 連鎖の手本どおり(章 [5,5,6,6,7,7]、
// 品質 350→750、SP 300→600・ジェム 15→40)。3件目にお礼に月露2個・品質150。
// 特性は、その章までに現実に付けられるものだけを選んだ。実測の方法は、
// 環に入る素材の traitCands の和に fuse(章)を掛けて付けられる特性を求め、
// さらに親の特性を環に入れる具体的な経路まで確かめたもの。
// どの特性も、その章で初めて付けられるものになっている。
// 第6章の2件は第6章の素材で解ける合成特性で、白銀板には「名工の手」
// (極上は第4章の青くろがねなど、目利きの目は第6章の針金つる・花蜜玉など)、
// 鎖編みの胴には「城塞」(身構えは第2章の樫の芯など、厚い鋼は第6章の虹の欠片・
// こだま木など)。第7章の2件は第7章の素材で解ける合成特性で、砂刃の杖には
// 「必殺の刃」(力の実は第5章の砂漠の硝子砂など、急所読みは第7章の霜の松・
// 雪の下草など)、鉄壁の札には「鉄のいばら」(鉄の殻は第4章の青くろがねなど、
// 針山は第7章の霜の松・雪の下草など)。第8章の2件は第8章の素材で解ける
// 合成特性で、灼熱弾には「大爆炎」(とどろくは第6章の硝子の花など、火の心は
// 第8章の火の泉・火ぼたるなど)、竜角の杖には同じ系統の下の段と上の段を
// 掛け合わせる「勇将の心得」(力の実は第5章の砂漠の硝子砂など、力の大樹は
// 第7章の冬いちご・透き魚など)。実測のスクリプトと出力は
// ~/workspace/goals/goal-3/hidden_files/ の measure-traits-r25.mjs・
// traits-out-r25.txt。要求品はすべて心得レシピで、key / explore 種と
// ひらめき品は使わない。第5章の看板3品と磨き硝子も使わない。特性付きの品は
// 1個ずつ納める。開始章が第6章のため、tests/test.mjs と
// tests/test36_requests.mjs と tests/test70_requests.mjs の受付中一覧の
// 期待値に ab1 が加わる(仕様変更への追従で、期待値を弱める変更ではない)。
// node tests/test74_requests.mjs で直接実行できる。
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
  const r = { item: 'mithrilplate', q: 30, n: 1, trait: 'f24' };
  assert.equal(G.deliverableCount(s, r), 0, '品がないと0');
  s.inv.push(it(s.uid++, 'mithrilplate', 400, [])); // 特性なし
  assert.equal(G.deliverableCount(s, r), 0, '特性なしの品は納められない');
  s.inv.push(it(s.uid++, 'mithrilplate', 400, ['q1'])); // 別の特性
  assert.equal(G.deliverableCount(s, r), 0, '別の特性の品は納められない');
  s.inv.push(it(s.uid++, 'mithrilplate', 400, ['f24']));
  assert.equal(G.deliverableCount(s, r), 1, '特性付きの品だけ数える');
});

test('合成特性は、ちょうどその特性を持つ品だけが対象になる', () => {
  const s = G.newGame();
  const r = { item: 'sandblade', q: 30, n: 1, trait: 'f13' };
  s.inv.push(it(s.uid++, 'sandblade', 500, ['p2', 'k2'])); // 親だけではだめ
  assert.equal(G.deliverableCount(s, r), 0, '親の特性だけでは合成特性にならない');
  s.inv.push(it(s.uid++, 'sandblade', 500, ['f13']));
  assert.equal(G.deliverableCount(s, r), 1);
});

const chain = G.REQUESTS.filter(r => r.chain === 'master');
const EXPECT = {
  ids: ['ab1', 'ab2', 'ab3', 'ab4', 'ab5', 'ab6'],
  items: ['mithrilplate', 'chainmail', 'sandblade', 'ironward', 'meltbomb', 'drakestaff'],
  traits: ['f24', 'f26', 'f13', 'f18', 'f14', 'm_p_2'],
  ch: [5, 5, 6, 6, 7, 7], q: [350, 400, 450, 550, 650, 750], n: [1, 1, 1, 1, 1, 1],
  sp: [300, 350, 400, 450, 500, 600], gem: [15, 18, 22, 25, 30, 40],
};

test('新しい連鎖 master は6件で、品・特性・章・品質・数・報酬が手本どおり', () => {
  // 連鎖は detour の追加で33本になった(第6の特性連鎖の追加。仕様変更への追従)
  assert.equal(G.REQUEST_CHAINS.length, 33, '連鎖は33本のはず');
  const c = G.REQUEST_CHAINS.find(x => x.id === 'master');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'ゲン', '依頼主がちがう');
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
  for (const id of ['suncharm', 'sunmirror', 'sunstaff', 'lens']) assert.ok(!chain.some(r => r.item === id), 'master が ' + id + ' を要求している');
  // 3件目にお礼に月露2個・品質150
  assert.deepEqual(chain[2].reward.give, [['moondew', 2, 150]], '3件目のお礼がちがう');
  // 6件目にレシピの報酬はない(6件の連鎖の手本どおり)
  assert.ok(!chain[5].reward.recipe, '6件目にレシピの報酬がある');
  // 依頼の id は他の連鎖と重ならない(a〜z・aa を使い切ったため ab1〜ab6)
  const ids = new Set(G.REQUESTS.map(r => r.id));
  assert.equal(ids.size, G.REQUESTS.length, '依頼の id が重なる');
});

test('連鎖の中では品も特性も重ならず、品の再利用は既存の連鎖の品だけ', () => {
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
  assert.equal(new Set(chain.map(r => r.trait)).size, 6, '連鎖の中で特性が重なる');
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'master').map(r => r.item));
  const reused = { mithrilplate: 'b5', chainmail: 't6', sandblade: 'x6', ironward: 'e3', meltbomb: 'm5', drakestaff: 'g3' };
  for (const r of chain) {
    assert.ok(old.has(r.item), r.id + ' の品 ' + r.item + ' は既存の連鎖の品ではない');
    assert.equal(G.requestById(reused[r.item]).item, r.item, r.item + ' のもとの依頼がちがう');
  }
});

test('第5章までは出ず、開始章から開く', () => {
  const s = G.newGame();
  assert.equal(G.requestState(s, G.requestById('ab1')), 'locked', 'ab1 が第1章で出ている');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 4;
  assert.equal(G.requestState(s, G.requestById('ab1')), 'locked', 'ab1 が第5章で出ている');
  s.chapter = 5;
  assert.equal(G.requestState(s, G.requestById('ab1')), 'open', 'ab1 が第6章で開かない');
  assert.equal(G.requestState(s, G.requestById('ab2')), 'wait', 'ab2 は第6章でも前の依頼が残れば出ない');
  s.chapter = 7;
  assert.equal(G.requestState(s, G.requestById('ab6')), 'wait', 'ab6 は第8章でも前の依頼が残れば出ない');
  // 第8章では新しい連鎖の最初の依頼も開いている
  assert.ok(G.availableRequests(s).some(r => r.id === 'ab1'), '第8章で ab1 が開かない');
});

test('特性付きの品で納品でき、特性なしの品では納品できない', () => {
  const s = G.newGame(); s.chapter = 5;
  const ab1 = G.requestById('ab1');
  assert.equal(G.deliver(s, 'ab1').ok, false, '品がないと納められない');
  s.inv.push(it(s.uid++, 'mithrilplate', 400, [])); // 品質は足りるが特性なし
  assert.equal(G.deliverableCount(s, ab1), 0, '特性なしの品は数に入らない');
  assert.equal(G.deliver(s, 'ab1').ok, false, '特性なしの品では納められない');
  s.inv.push(it(s.uid++, 'mithrilplate', 400, ['f24']));
  assert.equal(G.deliverableCount(s, ab1), 1);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('mithrilplate'));
  const r = G.deliver(s, 'ab1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(300 * rate));
  assert.equal(r.reward.gem, Math.round(15 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'ab2', '次の依頼が出る');
  assert.ok(s.inv.some(i => i.id === 'mithrilplate' && i.traits.length === 0), '特性なしの品は残る');
});

test('合成特性の依頼は、親の特性だけでは納められない', () => {
  const s = G.newGame(); s.chapter = 6;
  for (const id of ['ab1', 'ab2']) s.requests.done[id] = true;
  const ab3 = G.requestById('ab3');
  assert.equal(G.requestState(s, ab3), 'open');
  s.inv.push(it(s.uid++, 'sandblade', 500, ['p2', 'k2'])); // 親だけ
  assert.equal(G.deliverableCount(s, ab3), 0, '親の特性だけではだめ');
  assert.equal(G.deliver(s, 'ab3').ok, false, '親の特性だけでは納められない');
  s.inv.push(it(s.uid++, 'sandblade', 500, ['f13']));
  const r = G.deliver(s, 'ab3');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.given.length, 2, '月露が2個もらえる');
  assert.ok(r.reward.given.every(x => x.id === 'moondew' && x.q === 150), '月露は品質150');
  assert.equal(r.next?.id, 'ab4', '次の依頼が出る');
});

test('連鎖の最後まで納めると次はない', () => {
  const s = G.newGame(); s.chapter = 7;
  for (const id of ['ab1', 'ab2', 'ab3', 'ab4', 'ab5']) s.requests.done[id] = true;
  const ab6 = G.requestById('ab6');
  assert.equal(G.requestState(s, ab6), 'open');
  s.inv.push(it(s.uid++, 'drakestaff', 800, ['m_p_2']));
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('drakestaff'));
  const r = G.deliver(s, 'ab6');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(600 * rate));
  assert.equal(r.reward.gem, Math.round(40 * rate));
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
    const checked = checkTrait(r.item, r.trait, r.ch, 100, CAPS[r.ch]);
    assert.ok(checked?.ok, r.id + ' の調合ができない: ' + JSON.stringify(checked?.placements.map(p => p.ring + ':' + p.item.id)));
    assert.ok(checked.evaluate.pool.includes(r.trait), r.id + ' の特性 ' + r.trait + ' が調合の候補に出ない: ' + checked.evaluate.pool.join(','));
    assert.ok(checked.evaluate.traits.includes(r.trait), r.id + ' の特性 ' + r.trait + ' が選べない');
    assert.ok(checked.evaluate.slots >= 1, r.id + ' の特性の枠がない');
  }
});

test('特性付きの品は、実際に作ったものとして納められる', () => {
  // 調合で作った品(makeItem)にも特性が付き、そのまま納品できる
  const s = G.newGame(); s.chapter = 6;
  for (const id of ['ab1', 'ab2']) s.requests.done[id] = true;
  const made = makeWithTrait('sandblade', 'f13', 6, 800, CAPS[6]);
  assert.ok(made, '杖に f13 が付けられない');
  assert.ok(made.made.traits.includes('f13'), '作った杖に特性が付かない');
  assert.ok(made.made.q >= 450, '作った杖の品質が足りない: ' + made.made.q);
  made.made.uid = s.uid++;
  s.inv.push(made.made);
  assert.equal(G.deliverableCount(s, G.requestById('ab3')), 1, '作った特性付きの杖が納められない');
  assert.ok(G.deliver(s, 'ab3').ok, '作った特性付きの杖が納められない');
});

console.log(`test74_requests: ${n} tests passed`);
