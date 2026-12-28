// tests/test76_requests.mjs — 新しい依頼主1人の連鎖(ad1〜ad6)
// 特性の語り部ミオからの頼み。appraise に続く第3の特性連鎖で、依頼の定義の
// trait 欄(バッチ77)をそのまま使う。特定の特性を持つ品を納める6件の連鎖。
// 品は既存の連鎖の再利用で補う(薬草茶が mill と herb の2連鎖で使われている
// 前例と同じく、品の再利用は連鎖の切り口が別なら許されている)。特性の
// 切り口が別なので、同じ品でも別の頼みになる。連鎖の中では品も特性も重ならない。
// 章・品質・報酬の並びは第6章開始の master 連鎖の手本どおり(章 [5,5,6,6,7,7]、
// 品質 350→750、SP 300→600・ジェム 15→40)。3件目にお礼に月露2個・品質150。
// 特性は、その章までに現実に付けられるものだけを選んだ。実測の方法は、
// 環に入る素材の traitCands の和に fuse(章)を掛けて付けられる特性を求め、
// さらに親の特性を環に入れる具体的な経路まで確かめたもの。
// f28・f32 は第6章の素材で初めて付けられる合成特性で、将来の連鎖用に
// 残してあったもの。f28 は「聖なる手当て」(いたわるは第6章の硝子の花・
// 鏡の水・銀ばね蝶など、湧く癒しは第6章の虹の欠片・花蜜玉・影の灰など)、
// f32 は「攻防一体」(冴える刃は第5章の泉の甘露・砂さそり・砂泳ぎなど、
// 厚い鋼は第6章の虹の欠片・こだま木・影の灰など)。第7章の2件のうち
// 「大吹雪」は第7章の素材で初めて付けられる(とどろくは第6章の硝子の花など、
// 氷の心は第7章の雪解けの水・雪の下草など)。「大雷鳴」は第6章から付けられる
// ものを使う(とどろくは第6章の硝子の花など、雷の心は第6章の鳴り石・鏡の水・
// 白銀鉱など)。第7章で初めて付けられる合成特性は f13・f15・f18 の3種だけで、
// f13 と f18 は ab3・ab4 で使われているため、残る f15 を3件目に置き、
// 「大雷鳴」を4件目に置いた。第8章の2件は第8章の素材で初めて付けられる
// 上位の特性で、竜革の鎧には「要塞の心得」(鉄の殻は第4章の青くろがね・
// 岩わた・黒炭など、金剛の殻は第7章の冬いちご・雪獣の毛など)、火の鳥の
// 羽箒には「霊峰の生気」(みなぎるは第6章の硝子の花・銀ばね蝶・霜の松など、
// 満ちあふれるは第7章の万年氷・雪獣の毛など)。実測のスクリプトと出力は
// ~/workspace/goals/goal-3/hidden_files/ の measure-traits-r26.mjs・
// traits-out-r26.txt・first-per-item-r26.txt・probe-r26.mjs。要求品はすべて
// 心得レシピで、key / explore 種とひらめき品は使わない。第5章の看板3品と
// 磨き硝子も使わない。特性付きの品は1個ずつ納める。開始章が第6章のため、
// tests/test.mjs と tests/test36_requests.mjs と tests/test70_requests.mjs の
// 受付中一覧の期待値に ad1 が加わり、連鎖数の期待値も 29本から30本になる
// (仕様変更への追従で、期待値を弱める変更ではない)。特性連鎖の品を再利用
// しているため、tests/test39_requests.mjs・test47_requests.mjs・
// test56_requests.mjs・test70_requests.mjs の「既存」からも lore を除く。
// node tests/test76_requests.mjs で直接実行できる。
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
  const r = { item: 'elixir', q: 30, n: 1, trait: 'f28' };
  assert.equal(G.deliverableCount(s, r), 0, '品がないと0');
  s.inv.push(it(s.uid++, 'elixir', 400, [])); // 特性なし
  assert.equal(G.deliverableCount(s, r), 0, '特性なしの品は納められない');
  s.inv.push(it(s.uid++, 'elixir', 400, ['q1'])); // 別の特性
  assert.equal(G.deliverableCount(s, r), 0, '別の特性の品は納められない');
  s.inv.push(it(s.uid++, 'elixir', 400, ['f28']));
  assert.equal(G.deliverableCount(s, r), 1, '特性付きの品だけ数える');
});

test('合成特性は、ちょうどその特性を持つ品だけが対象になる', () => {
  const s = G.newGame();
  const r = { item: 'frostcloth', q: 30, n: 1, trait: 'f15' };
  s.inv.push(it(s.uid++, 'frostcloth', 500, ['b2', 'ui2'])); // 親だけではだめ
  assert.equal(G.deliverableCount(s, r), 0, '親の特性だけでは合成特性にならない');
  s.inv.push(it(s.uid++, 'frostcloth', 500, ['f15']));
  assert.equal(G.deliverableCount(s, r), 1);
});

const chain = G.REQUESTS.filter(r => r.chain === 'lore');
const EXPECT = {
  ids: ['ad1', 'ad2', 'ad3', 'ad4', 'ad5', 'ad6'],
  items: ['elixir', 'mirrorblade', 'frostcloth', 'zap', 'drakemail', 'phoenix'],
  traits: ['f28', 'f32', 'f15', 'f16', 'm_d_2', 'm_h_2'],
  ch: [5, 5, 6, 6, 7, 7], q: [350, 400, 450, 550, 650, 750], n: [1, 1, 1, 1, 1, 1],
  sp: [300, 350, 400, 450, 500, 600], gem: [15, 18, 22, 25, 30, 40],
};

test('新しい連鎖 lore は6件で、品・特性・章・品質・数・報酬が手本どおり', () => {
  // 連鎖は detour の追加で33本になった(第6の特性連鎖の追加。仕様変更への追従)
  assert.equal(G.REQUEST_CHAINS.length, 33, '連鎖は33本のはず');
  const c = G.REQUEST_CHAINS.find(x => x.id === 'lore');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'ミオ', '依頼主がちがう');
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
  for (const id of ['suncharm', 'sunmirror', 'sunstaff', 'lens']) assert.ok(!chain.some(r => r.item === id), 'lore が ' + id + ' を要求している');
  // 3件目にお礼に月露2個・品質150
  assert.deepEqual(chain[2].reward.give, [['moondew', 2, 150]], '3件目のお礼がちがう');
  // 6件目にレシピの報酬はない(6件の連鎖の手本どおり)
  assert.ok(!chain[5].reward.recipe, '6件目にレシピの報酬がある');
  // 依頼の id は他の連鎖と重ならない(a〜z・aa・ab・ac を使い切ったため ad1〜ad6)
  const ids = new Set(G.REQUESTS.map(r => r.id));
  assert.equal(ids.size, G.REQUESTS.length, '依頼の id が重なる');
});

test('連鎖の中では品も特性も重ならず、品の再利用は既存の連鎖の品だけ', () => {
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
  assert.equal(new Set(chain.map(r => r.trait)).size, 6, '連鎖の中で特性が重なる');
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'lore').map(r => r.item));
  const reused = { elixir: 'y5', mirrorblade: 'z4', frostcloth: 'c3', zap: 'r5', drakemail: 'g4', phoenix: 'o1' };
  for (const r of chain) {
    assert.ok(old.has(r.item), r.id + ' の品 ' + r.item + ' は既存の連鎖の品ではない');
    assert.equal(G.requestById(reused[r.item]).item, r.item, r.item + ' のもとの依頼がちがう');
  }
});

test('第5章までは出ず、開始章から開く', () => {
  const s = G.newGame();
  assert.equal(G.requestState(s, G.requestById('ad1')), 'locked', 'ad1 が第1章で出ている');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 4;
  assert.equal(G.requestState(s, G.requestById('ad1')), 'locked', 'ad1 が第5章で出ている');
  s.chapter = 5;
  assert.equal(G.requestState(s, G.requestById('ad1')), 'open', 'ad1 が第6章で開かない');
  assert.equal(G.requestState(s, G.requestById('ad2')), 'wait', 'ad2 は第6章でも前の依頼が残れば出ない');
  s.chapter = 7;
  assert.equal(G.requestState(s, G.requestById('ad6')), 'wait', 'ad6 は第8章でも前の依頼が残れば出ない');
  // 第8章では新しい連鎖の最初の依頼も開いている
  assert.ok(G.availableRequests(s).some(r => r.id === 'ad1'), '第8章で ad1 が開かない');
});

test('特性付きの品で納品でき、特性なしの品では納品できない', () => {
  const s = G.newGame(); s.chapter = 5;
  const ad1 = G.requestById('ad1');
  assert.equal(G.deliver(s, 'ad1').ok, false, '品がないと納められない');
  s.inv.push(it(s.uid++, 'elixir', 400, [])); // 品質は足りるが特性なし
  assert.equal(G.deliverableCount(s, ad1), 0, '特性なしの品は数に入らない');
  assert.equal(G.deliver(s, 'ad1').ok, false, '特性なしの品では納められない');
  s.inv.push(it(s.uid++, 'elixir', 400, ['f28']));
  assert.equal(G.deliverableCount(s, ad1), 1);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('elixir'));
  const r = G.deliver(s, 'ad1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(300 * rate));
  assert.equal(r.reward.gem, Math.round(15 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'ad2', '次の依頼が出る');
  assert.ok(s.inv.some(i => i.id === 'elixir' && i.traits.length === 0), '特性なしの品は残る');
});

test('合成特性の依頼は、親の特性だけでは納められない', () => {
  const s = G.newGame(); s.chapter = 6;
  for (const id of ['ad1', 'ad2']) s.requests.done[id] = true;
  const ad3 = G.requestById('ad3');
  assert.equal(G.requestState(s, ad3), 'open');
  s.inv.push(it(s.uid++, 'frostcloth', 500, ['b2', 'ui2'])); // 親だけ
  assert.equal(G.deliverableCount(s, ad3), 0, '親の特性だけではだめ');
  assert.equal(G.deliver(s, 'ad3').ok, false, '親の特性だけでは納められない');
  s.inv.push(it(s.uid++, 'frostcloth', 500, ['f15']));
  const r = G.deliver(s, 'ad3');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.given.length, 2, '月露が2個もらえる');
  assert.ok(r.reward.given.every(x => x.id === 'moondew' && x.q === 150), '月露は品質150');
  assert.equal(r.next?.id, 'ad4', '次の依頼が出る');
});

test('連鎖の最後まで納めると次はない', () => {
  const s = G.newGame(); s.chapter = 7;
  for (const id of ['ad1', 'ad2', 'ad3', 'ad4', 'ad5']) s.requests.done[id] = true;
  const ad6 = G.requestById('ad6');
  assert.equal(G.requestState(s, ad6), 'open');
  s.inv.push(it(s.uid++, 'phoenix', 800, ['m_h_2']));
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('phoenix'));
  const r = G.deliver(s, 'ad6');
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
// 中間素材にはひらめき品を使わない(ひらめき品は要求品に使わないだけでなく、
// 親の運搬にも使わない)。そのため noSpark を付け、配置と作った中間素材に
// ひらめき品が混ざっていないことも確かめる。
const NO_SPARK = { noSpark: true };
const assertNoSpark = (checked, id) => {
  for (const p of checked.placements) assert.ok(!RECIPES[p.item.id]?.spark, id + ' の配置にひらめき品 ' + p.item.id + ' が混ざっている');
  for (const s of checked.steps) assert.ok(!RECIPES[s.midId]?.spark, id + ' の中間素材にひらめき品 ' + s.midId + ' が混ざっている');
};

test('求める特性は、その章までの調合で実際に付けられる', () => {
  for (const r of chain) {
    // 合成特性はその章までに解けていること。基本特性に解禁の章はない
    assert.ok((TRAITS[r.trait].ch ?? 0) <= r.ch, r.id + ' の特性 ' + r.trait + ' は第' + (r.ch + 1) + '章までに解けない');
    // 親はすべて採取で付く基本特性(寄り道・周回特性は要らない)
    const parents = TRAITS[r.trait].from || [r.trait];
    for (const p of parents) assert.match(p, /^[a-z]+[1-3]$/, r.id + ' の親 ' + p + ' は基本特性ではない');
    const checked = checkTrait(r.item, r.trait, r.ch, 100, CAPS[r.ch], NO_SPARK);
    assert.ok(checked?.ok, r.id + ' の調合ができない: ' + JSON.stringify(checked?.placements.map(p => p.ring + ':' + p.item.id)));
    assert.ok(checked.evaluate.pool.includes(r.trait), r.id + ' の特性 ' + r.trait + ' が調合の候補に出ない: ' + checked.evaluate.pool.join(','));
    assert.ok(checked.evaluate.traits.includes(r.trait), r.id + ' の特性 ' + r.trait + ' が選べない');
    assert.ok(checked.evaluate.slots >= 1, r.id + ' の特性の枠がない');
    assertNoSpark(checked, r.id);
  }
});

test('特性付きの品は、実際に作ったものとして納められる', () => {
  // 調合で作った品(makeItem)にも特性が付き、そのまま納品できる
  const s = G.newGame(); s.chapter = 6;
  for (const id of ['ad1', 'ad2']) s.requests.done[id] = true;
  const made = makeWithTrait('frostcloth', 'f15', 6, 800, CAPS[6], NO_SPARK);
  assert.ok(made, '霜織りに f15 が付けられない');
  assert.ok(made.made.traits.includes('f15'), '作った霜織りに特性が付かない');
  assert.ok(made.made.q >= 450, '作った霜織りの品質が足りない: ' + made.made.q);
  assertNoSpark(made, 'ad3');
  made.made.uid = s.uid++;
  s.inv.push(made.made);
  assert.equal(G.deliverableCount(s, G.requestById('ad3')), 1, '作った特性付きの霜織りが納められない');
  assert.ok(G.deliver(s, 'ad3').ok, '作った特性付きの霜織りが納められない');
});

console.log(`test76_requests: ${n} tests passed`);
