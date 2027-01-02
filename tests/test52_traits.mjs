// バッチ52: 合成特性を5種追加(f29・f30・f32・u14・z03)。
// f31「学究の眼」(q2+e2)は自動プレイの配置で親が頻出し、品質+38・経験+30% が
// 付いて1周目の結果を変えたため、スコープを絞って外した。
// (バッチ53で f31 を親 q2+x_star に変えて追加し直したため、総数は67種・202種に
//  なった。詳しくは tests/test53_traits.mjs)
// - 親の組み合わせで合成できる・解ける章より前は合成できない・効果が正しい
// - 親の組み合わせが既存の合成表と重ならない(同じ親ペアは一つだけ)
import assert from 'node:assert/strict';
import { fuse, TRAITS, FUSIONS } from '../src/data/traits.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };

// [id, 親1, 親2, 解ける章(ch), ランク, 効き目]
const NEW = [
  ['f29', 'e1', 'n1', 2, 4, { expUp: 24, dropUp: 30 }],
  ['f30', 'gu1', 'af1', 2, 4, { guardUp: 25, atk: 12 }],
  ['f32', 'af2', 'df2', 4, 4, { atk: 14, def: 12 }],
  ['u14', 'f05', 'x_wish', 6, 5, { expUp: 40, dropUp: 40, qual: 35 }],
  ['z03', 'u02', 'u05', 8, 6, { atkP: 30, defP: 30, critDmg: 40, guardUp: 30 }],
];

test('合成特性は全部で72種・特性の総数は211種(バッチ78で f33〜f35・u15・z04 を5種追加。秘境の4種で 207 → 211)', () => {
  assert.equal(FUSIONS.length, 72);
  assert.equal(Object.keys(TRAITS).length, 211);
  const byRank = {};
  for (const t of Object.keys(TRAITS)) byRank[TRAITS[t].rank] = (byRank[TRAITS[t].rank] || 0) + 1;
  assert.deepEqual(byRank, { 1: 38, 2: 44, 3: 57, 4: 41, 5: 21, 6: 10 });
});

for (const [id, a, b, ch, rank, eff] of NEW) {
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
  for (const [id, a, b] of NEW) {
    const key = [a, b].sort().join('+');
    assert.equal(pairs.filter(p => p === key).length, 1, `${id} の親ペア ${key} は一つだけ`);
  }
});

test('基本の特性は上の段階でも親になれる(段1どうしの合成に段2を入れてもよい)', () => {
  assert.ok(fuse(['e2', 'n3'], 2).includes('f29'), 'e2+n3 でも宝の探求');
  assert.ok(fuse(['af3', 'df3'], 4).includes('f32'), 'af3+df3 でも攻防一体');
});

test('上位の合成は下の合成から連鎖する(中間の合成特性が先に生まれる)', () => {
  assert.ok(fuse(['q1', 'e1', 'x_wish'], 6).includes('u14'), 'q1+e1 から f05 が生まれ、x_wish と合わさって u14 になる');
  assert.ok(!fuse(['q1', 'e1', 'x_wish'], 5).includes('u14'), '第6章より前は u14 にならない');
  assert.ok(fuse(['f13', 'f21', 'f18', 'f26'], 8).includes('z03'), 'u02 と u05 が生まれ、合わさって z03 になる');
  assert.ok(!fuse(['f13', 'f21', 'f18', 'f26'], 7).includes('z03'), '第8章より前は z03 にならない');
});

test('新特性の効果は説明文と一致する', () => {
  for (const [id] of NEW) assert.ok(TRAITS[id].desc.length > 0 && !TRAITS[id].desc.includes('undefined'), `${id} の説明`);
  assert.equal(TRAITS.f29.desc, '経験+24%・落とし物+30%');
  assert.equal(TRAITS.z03.desc, '攻撃+30%・防御+30%・会心の傷+40%・守り+30%');
});

console.log(n + ' tests OK');
