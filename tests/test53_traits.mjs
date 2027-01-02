// バッチ53: 合成特性 f31「学究の眼」を、寄り道特性を親にして追加し直す。
// バッチ52の当初案(q2+e2)は自動プレイの配置で親が頻出し、品質+38・経験+30% が
// 付いて1周目の結果を変えたため外された。親の一方を寄り道の特性 x_star
// (星降りの加護・星降り草原でしか付かない)に変え、効果・段・解ける章はそのまま
// (品質+38・経験+30%、ランク4、第5章)にしてある。自動プレイは寄り道の地方に
// 行かず、寄り道の主を倒しても戦利品を受け取らないため、x_star は素材に付かず
// f31 は自動プレイの結果を変えない(診断は「基本の採取だけでは f31 にならない」)。
// - 親の組み合わせで合成できる・解ける章より前は合成できない・効果が正しい
// - 親の組み合わせが既存の合成表と重ならない(同じ親ペアは一つだけ)
// - 段と解ける章の規則(段2を含む f は第5章から)に沿う
import assert from 'node:assert/strict';
import { fuse, TRAITS, FUSIONS, TRAIT_POOLS, SIDE_TRAITS } from '../src/data/traits.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };

test('合成特性は全部で72種・特性の総数は211種(バッチ78で f33〜f35・u15・z04 を5種追加。秘境の4種で 207 → 211)', () => {
  assert.equal(FUSIONS.length, 72);
  assert.equal(Object.keys(TRAITS).length, 211);
  const byRank = {};
  for (const t of Object.keys(TRAITS)) byRank[TRAITS[t].rank] = (byRank[TRAITS[t].rank] || 0) + 1;
  assert.deepEqual(byRank, { 1: 38, 2: 44, 3: 57, 4: 41, 5: 21, 6: 10 });
});

test('f31「学究の眼」は q2+x_star で第5章から合成できる', () => {
  assert.equal(TRAITS.f31.name, '学究の眼');
  assert.equal(TRAITS.f31.rank, 4);
  assert.deepEqual(TRAITS.f31.eff, { qual: 38, expUp: 30 });
  assert.deepEqual(TRAITS.f31.from, ['q2', 'x_star']);
  assert.equal(TRAITS.f31.ch, 4);
  assert.ok(fuse(['q2', 'x_star'], 4).includes('f31'), '解ける章で合成できる');
  assert.ok(!fuse(['q2', 'x_star'], 3).includes('f31'), '解ける章より前は合成できない');
  assert.ok(!fuse(['q2'], 4).includes('f31'), '親が一つだけでは合成できない');
  assert.ok(!fuse(['x_star'], 4).includes('f31'), '寄り道の親だけでも合成できない');
  assert.ok(!fuse(['q2', 'x_star']).includes('f31'), '章を渡さなければ合成しない');
});

test('親の組み合わせは既存の合成表と重ならない(同じ親ペアは一つだけ)', () => {
  const pairs = FUSIONS.map(([, a, b]) => [a, b].sort().join('+'));
  assert.equal(pairs.length, new Set(pairs).size, '合成表の中に同じ親ペアはない');
  assert.equal(pairs.filter(p => p === 'q2+x_star').length, 1, 'f31 の親ペア q2+x_star は一つだけ');
  for (const [id, a, b] of FUSIONS) {
    const key = [a, b].sort().join('+');
    assert.equal(pairs.filter(p => p === key).length, 1, `${id} の親ペア ${key} は一つだけ`);
  }
});

test('段と解ける章の規則に沿う(段2の親を含む f は第5章から)', () => {
  // 段1どうしの f29 は第3章(ch=2)から、段2を含む f31・f32 は第5章(ch=4)から
  assert.equal(TRAITS.f29.ch, 2);
  assert.equal(TRAITS.f31.ch, 4);
  assert.equal(TRAITS.f32.ch, 4);
  assert.ok(fuse(['e1', 'n1'], 2).includes('f29'), '段1どうしは第3章から');
  assert.ok(!fuse(['q2', 'x_star'], 2).includes('f31'), '段2を含む f31 は第3章ではまだ解けない');
  assert.equal(TRAITS.f31.rank, 4, 'f の段はランク4');
});

test('基本の特性は上の段階でも親になれる(q3 でも f31 になる)', () => {
  assert.ok(fuse(['q3', 'x_star'], 4).includes('f31'), 'q3+x_star でも学究の眼');
  assert.ok(!fuse(['q1', 'x_star'], 4).includes('f31'), 'q1 では段が足りず f31 にならない');
});

test('旧い親ペア q2+e2 では合成できない(バッチ52で外した組み合わせに戻らない)', () => {
  assert.ok(!fuse(['q2', 'e2'], 4).includes('f31'), 'q2+e2 では学究の眼にならない');
  assert.ok(!fuse(['q2', 'e2', 'e3'], 8).includes('f31'), 'e の上の段階を足してもならない');
  assert.ok(!fuse(['q2', 'e1'], 8).includes('f31'), 'q2+e1 でもならない');
});

test('x_star は寄り道の特性で、星降り草原(寄り道0)でしか付かない', () => {
  assert.equal(TRAITS.x_star.name, '星降りの加護');
  assert.equal(TRAITS.x_star.side, 0);
  assert.deepEqual(SIDE_TRAITS[0], ['x_star', 'x_wish']);
  assert.ok(!TRAIT_POOLS.flat().includes('x_star'), 'x_star は基本の採取の候補にない');
});

test('基本の採取だけでは f31 にならない(自動プレイへの影響がないことの診断)', () => {
  // 自動プレイは寄り道の地方に行かず、寄り道の主の戦利品も受け取らないため、
  // 素材に付くのは基本の特性だけで、f31 は決して合成できない
  assert.ok(!fuse([...TRAIT_POOLS.flat()], 8).includes('f31'), '基本の特性だけでは f31 にならない');
  assert.ok(fuse([...TRAIT_POOLS.flat(), ...SIDE_TRAITS.flat()], 8).includes('f31'), '寄り道の特性がそろうと f31 になる');
  assert.ok(!fuse([...TRAIT_POOLS.flat(), 'x_wish'], 8).includes('f31'), '違う寄り道の特性ではならない');
});

test('新特性の効果は説明文と一致する', () => {
  assert.ok(TRAITS.f31.desc.length > 0 && !TRAITS.f31.desc.includes('undefined'), 'f31 の説明');
  assert.equal(TRAITS.f31.desc, '品質+38・経験+30%');
});

test('f31 の親はどちらもどこかで付く(基本 q2 と寄り道 x_star)', () => {
  assert.ok(TRAIT_POOLS.flat().includes('q2'), 'q2 は基本の採取で付く');
  assert.ok(SIDE_TRAITS.flat().includes('x_star'), 'x_star は寄り道で付く');
  assert.ok(fuse(['q2', 'x_star'], 8).includes('f31'), '第8章でも合成できる');
});

console.log(n + ' tests OK');
