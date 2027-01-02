// バッチ78: 合成特性を5種追加する(第2弾)。第1バッチは f33・f34・f35 の3種、
// 第2バッチは u15・z04 の2種。5種とも親の一方は寄り道の特性か、
// 寄り道の特性を親に持つ合成特性で、自動プレイでは素材に付かない。
// 段と解ける章の規則は、f は段1どうし=第3章・段2を含む=第5章、
// 上位 u は第7章、最上位 z は第9章(ch は 0 始まりで 2・4・6・8)。
// - 親の組み合わせで合成できる・解ける章より前は合成できない・効果が正しい
// - 親の組み合わせが既存の合成表と重ならない(同じ親ペアは一つだけ)
// - 基本の採取だけでは合成できない(自動プレイへの影響がないことの診断)
import assert from 'node:assert/strict';
import { fuse, TRAITS, FUSIONS, TRAIT_POOLS, SIDE_TRAITS } from '../src/data/traits.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };

// [id, 親1, 親2, 解ける章(ch), ランク, 効き目]
const NEW_F = [
  ['f33', 'r2', 'x_ape', 4, 4, { brkE: 55, brokenE: 30 }],
  ['f34', 'k2', 'x_fang', 4, 4, { critE: 15, critDmg: 32 }],
  ['f35', 'h2', 'x_root', 4, 4, { hp: 70, leech: 8 }],
];
// 上位・最上位。[u15 は f31(寄り道 x_star を親に持つ)+x_gold、
// z04 は u14+x_wish 系と u15 の組み合わせで、どちらも寄り道の特性が要る]
const NEW_UZ = [
  ['u15', 'f31', 'x_gold', 6, 5, { qual: 55, expUp: 35, rare: 35 }],
  ['z04', 'u14', 'u15', 8, 6, { qual: 70, expUp: 55, dropUp: 55, rare: 40 }],
];
const NEW_ALL = [...NEW_F, ...NEW_UZ];

test('合成特性は全部で72種・特性の総数は211種(バッチ78で f33〜f35・u15・z04 を5種追加。秘境の4種で 207 → 211)', () => {
  assert.equal(FUSIONS.length, 72);
  assert.equal(Object.keys(TRAITS).length, 211);
  const byRank = {};
  for (const t of Object.keys(TRAITS)) byRank[TRAITS[t].rank] = (byRank[TRAITS[t].rank] || 0) + 1;
  assert.deepEqual(byRank, { 1: 38, 2: 44, 3: 57, 4: 41, 5: 21, 6: 10 });
});

for (const [id, a, b, ch, rank, eff] of NEW_ALL) {
  test(`${id}「${TRAITS[id].name}」は ${a}+${b} で第${ch + 1}章から合成できる`, () => {
    assert.equal(TRAITS[id].rank, rank);
    assert.deepEqual(TRAITS[id].eff, eff);
    assert.deepEqual(TRAITS[id].from, [a, b]);
    assert.equal(TRAITS[id].ch, ch);
    assert.ok(fuse([a, b], ch).includes(id), '解ける章で合成できる');
    assert.ok(!fuse([a, b], ch - 1).includes(id), '解ける章より前は合成できない');
    assert.ok(!fuse([a], ch).includes(id), '親が一つだけでは合成できない');
    assert.ok(!fuse([a, b]).includes(id), '章を渡さなければ合成しない');
  });
}

test('親の組み合わせは既存の合成表と重ならない(同じ親ペアは一つだけ)', () => {
  const pairs = FUSIONS.map(([, a, b]) => [a, b].sort().join('+'));
  assert.equal(pairs.length, new Set(pairs).size, '合成表の中に同じ親ペアはない');
  for (const [id, a, b] of NEW_ALL) {
    const key = [a, b].sort().join('+');
    assert.equal(pairs.filter(p => p === key).length, 1, `${id} の親ペア ${key} は一つだけ`);
  }
});

test('段と解ける章の規則に沿う(段2の親を含む f は第5章から)', () => {
  // 段1どうしの f29 は第3章(ch=2)から、段2を含む f33〜f35 は第5章(ch=4)から
  assert.equal(TRAITS.f29.ch, 2);
  for (const [id] of NEW_F) assert.equal(TRAITS[id].ch, 4, `${id} は ch=4`);
  assert.ok(fuse(['e1', 'n1'], 2).includes('f29'), '段1どうしは第3章から');
  assert.ok(!fuse(['r2', 'x_ape'], 2).includes('f33'), '段2を含む f33 は第3章ではまだ解けない');
  for (const [id] of NEW_F) assert.equal(TRAITS[id].rank, 4, `${id} は f の段でランク4`);
});

test('基本の特性は上の段階でも親になれる(段3を入れてもよい)', () => {
  assert.ok(fuse(['r3', 'x_ape'], 4).includes('f33'), 'r3+x_ape でも大岩の轟き');
  assert.ok(fuse(['k3', 'x_fang'], 4).includes('f34'), 'k3+x_fang でも王獣の一閃');
  assert.ok(fuse(['h3', 'x_root'], 4).includes('f35'), 'h3+x_root でも大樹の息吹');
  assert.ok(!fuse(['r1', 'x_ape'], 4).includes('f33'), 'r1 では段が足りず f33 にならない');
});

test('新特性の効果は説明文と一致する', () => {
  for (const [id] of NEW_ALL) assert.ok(TRAITS[id].desc.length > 0 && !TRAITS[id].desc.includes('undefined'), `${id} の説明`);
  assert.equal(TRAITS.f33.desc, '殴りの崩し+55%・崩れへの傷+30%');
  assert.equal(TRAITS.f34.desc, '会心の確率+15%・会心の傷+32%');
  assert.equal(TRAITS.f35.desc, '体力+70・吸収 8%');
  assert.equal(TRAITS.u15.desc, '品質+55・経験+35%・珍しい素材+35%');
  assert.equal(TRAITS.z04.desc, '品質+70・経験+55%・落とし物+55%・珍しい素材+40%');
});

test('上位の合成は下の合成から連鎖する(中間の合成特性が先に生まれる)', () => {
  // u15 は f31(q2+x_star)から生まれ、x_gold と合わさる
  assert.ok(fuse(['q2', 'x_star', 'x_gold'], 6).includes('u15'), 'q2+x_star から f31 が生まれ、x_gold と合わさって u15 になる');
  assert.ok(!fuse(['q2', 'x_star', 'x_gold'], 5).includes('u15'), '第7章より前は u15 にならない');
  // z04 は u14(q1+e1+x_wish)と u15(q2+x_star+x_gold)から生まれる
  assert.ok(fuse(['q1', 'e1', 'x_wish', 'q2', 'x_star', 'x_gold'], 8).includes('z04'), 'u14 と u15 が生まれ、合わさって z04 になる');
  assert.ok(!fuse(['q1', 'e1', 'x_wish', 'q2', 'x_star', 'x_gold'], 7).includes('z04'), '第9章より前は z04 にならない');
  assert.ok(!fuse(['q1', 'e1', 'x_wish', 'q2', 'x_star'], 8).includes('z04'), 'x_gold がなければ u15 が生まれず z04 にならない');
});

test('段と解ける章の規則に沿う(u は第7章、z は第9章から)', () => {
  assert.equal(TRAITS.u15.ch, 6);
  assert.equal(TRAITS.z04.ch, 8);
  assert.equal(TRAITS.u15.rank, 5, 'u の段はランク5');
  assert.equal(TRAITS.z04.rank, 6, 'z の段はランク6');
});

test('f の新特性の親はどちらもどこかで付く(基本の段2と寄り道)', () => {
  for (const [id, a, b] of NEW_F) {
    assert.ok(TRAIT_POOLS.flat().includes(a), `${id} の親 ${a} は基本の採取で付く`);
    assert.ok(SIDE_TRAITS.flat().includes(b), `${id} の親 ${b} は寄り道で付く`);
    assert.ok(fuse([a, b], 8).includes(id), `${id} は第8章でも合成できる`);
  }
});

test('u・z の新特性の親は寄り道の特性をたどれば付く', () => {
  // u15 の親 f31 は q2+x_star から、z04 の親 u14・u15 はそれぞれ
  // q1+e1+x_wish、q2+x_star+x_gold から生まれる(どれも寄り道の特性が要る)
  assert.ok(fuse(['q2', 'x_star'], 6).includes('f31'), 'u15 の親 f31 は q2+x_star から生まれる');
  assert.ok(fuse(['q1', 'e1', 'x_wish'], 6).includes('u14'), 'z04 の親 u14 は q1+e1+x_wish から生まれる');
  assert.ok(fuse(['q2', 'x_star', 'x_gold'], 6).includes('u15'), 'z04 の親 u15 は q2+x_star+x_gold から生まれる');
});

test('基本の採取だけでは新特性にならない(自動プレイへの影響がないことの診断)', () => {
  // 自動プレイは寄り道の地方に行かないため、素材に付くのは基本の特性だけ。
  // 5種とも親の一方が寄り道の特性か、寄り道の特性を親に持つ合成特性なので、
  // 基本の特性だけでは決して合成できない
  const basicOnly = fuse([...TRAIT_POOLS.flat()], 8);
  for (const [id] of NEW_ALL) assert.ok(!basicOnly.includes(id), `基本の特性だけでは ${id} にならない`);
  const withSide = fuse([...TRAIT_POOLS.flat(), ...SIDE_TRAITS.flat()], 8);
  for (const [id] of NEW_ALL) assert.ok(withSide.includes(id), `寄り道の特性がそろうと ${id} になる`);
});

console.log(n + ' tests OK');
