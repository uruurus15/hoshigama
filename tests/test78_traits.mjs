// tests/test78_traits.mjs — z01・z04 の実調合での検証(寄り道特性を環に入れる行き方)
// tests/trait_check.mjs の共有ヘルパーが寄り道特性の運び手を扱えるようになった
// ため、test77 では検証できなかった z01・z04 を実調合で確かめる。ゲーム本体の
// 規則(src/)は変えない。
//
// 背景: 寄り道特性は採取素材の traitCands には決して出ない。だが寄り道の地方で
// 採取した素材には、採取時の寄り道の抽選で付くことがある(src/game.js の
// rollTraits の side の分岐: 確率 0.22*(1+bonus) で、その地方の寄り道特性
// (SIDE_TRAITS[side])のどちらか1つ)。だから寄り道特性の運び手は、その地方の
// 採取表にある素材で、環に入るもの。寄り道の地方へは入口の障害物を開ける道具が
// 要るが、開けたあとはその地方の素材を繰り返し採取でき、ほしい寄り道特性が
// 付いたものを拾える(基本特性の抽選と同じく、繰り返し採取するしかない)。
// 運び手は採取素材そのものなので、融合特性を付ける第1段階(rawOnly)でも使える。
// 下の経路で使う運び手は、すべて道具なしの表にもある(道具なしで採れる)。
//
// 確かめる具体的な経路(第9章 ch=8):
// - z01 星の大釜の加護(u01 勇者の器 + x_sky 天頂の光)→ 星くず大花火(nova)
//   第1段階: 黒色火薬に f01 を付ける(環0 硝石[p1]・環1 樹脂[d1])、
//   黒色火薬に f12 を付ける(環0 硝石[d1]・環1 夜の実[h1])。
//   第2段階: 黒色火薬に u01 を付ける(環0 黒色火薬[f01]・環1 赤い実・
//   環2 黒色火薬[f12])。第3段階: 星くず大花火の環0(粉)に黒色火薬[u01]、
//   環1(宝石)に星砂[x_sky]を入れる。星砂は雲の浮き島(寄り道7番・第9章)
//   で採れる素材で、環1の宝石に入る。
// - z04 星降りの宝庫(u14 星降りの学び + u15 黄金の学究)→ 星くず大花火(nova)
//   第1段階: 黒色火薬に f05 を付ける(環0 石炭[q1]・環1 赤い実・
//   環2 火とかげの尾[e1])、真珠粉に f31 を付ける(環0 硝子の花[q2]・
//   環1 硝石[x_star])。硝石は星降り草原(寄り道0番・第2章)で採れる素材で、
//   x_star(寄り道0番の特性)を運ぶ。
//   第2段階: 黒色火薬に u14 を付ける(環0 黒色火薬[f05]・環1 夜の実[x_wish])、
//   真珠粉に u15 を付ける(環0 真珠粉[f31]・環1 砂時計[x_gold])。夜の実は
//   星降り草原(寄り道0番)で採れる素材で x_wish を、砂時計は蜃気楼の市跡
//   (寄り道3番・第5章)で採れる素材で x_gold を運ぶ。
//   第3段階: 星くず大花火の環0(粉)に黒色火薬[u14]、環1(宝石)に真珠粉[u15]
//   を入れる。
// node tests/test78_traits.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES, MATERIALS, TRAITS, SIDE_TRAITS, fuse } from '../src/data.js';
import { evaluate, fits, makeItem } from '../src/alchemy.js';
import { craftWithTrait, buildPlacements, checkTrait, carrierFor, sideMats } from './trait_check.mjs';

let n = 0;
const test = (name, fn) => { fn(); n++; };

test('z01・z04 は第9章から解ける最上位の合成特性で、親に寄り道特性を持つ', () => {
  assert.equal(TRAITS.z01.name, '星の大釜の加護');
  assert.deepEqual(TRAITS.z01.from, ['u01', 'x_sky']);
  assert.equal(TRAITS.z01.ch, 8, 'z01 は第9章から');
  assert.equal(TRAITS.z01.rank, 6);
  assert.deepEqual(TRAITS.z01.eff, { atkP: 35, defP: 35, hpP: 35, qual: 50 });
  assert.equal(TRAITS.z04.name, '星降りの宝庫');
  assert.deepEqual(TRAITS.z04.from, ['u14', 'u15']);
  assert.equal(TRAITS.z04.ch, 8, 'z04 は第9章から');
  assert.equal(TRAITS.z04.rank, 6);
  assert.deepEqual(TRAITS.z04.eff, { qual: 70, expUp: 55, dropUp: 55, rare: 40 });
  assert.equal(TRAITS.u01.ch, 6, 'u01 は第7章から');
  assert.equal(TRAITS.u14.ch, 6, 'u14 は第7章から');
  assert.equal(TRAITS.u15.ch, 6, 'u15 は第7章から');
  assert.deepEqual(TRAITS.u14.from, ['f05', 'x_wish']);
  assert.deepEqual(TRAITS.u15.from, ['f31', 'x_gold']);
  assert.deepEqual(TRAITS.f31.from, ['q2', 'x_star']);
  assert.ok(fuse(['u01', 'x_sky'], 8).includes('z01'), '第9章で u01+x_sky から z01 が生まれない');
  assert.ok(!fuse(['u01', 'x_sky'], 7).includes('z01'), '第8章で z01 が生まれる');
  assert.ok(fuse(['u14', 'u15'], 8).includes('z04'), '第9章で u14+u15 から z04 が生まれない');
  assert.ok(!fuse(['u14', 'u15'], 7).includes('z04'), '第8章で z04 が生まれる');
});

test('寄り道特性は地方ごとに決まり、traitCands には出ない', () => {
  // TRAITS の side は寄り道の番号。x_sky は7番(雲の浮き島)、x_wish・x_star は
  // 0番(星降り草原)、x_gold は3番(蜃気楼の市跡)
  assert.equal(TRAITS.x_sky.side, 7);
  assert.equal(TRAITS.x_wish.side, 0);
  assert.equal(TRAITS.x_star.side, 0);
  assert.equal(TRAITS.x_gold.side, 3);
  assert.deepEqual(SIDE_TRAITS[7], ['x_cloud', 'x_sky']);
  assert.deepEqual(SIDE_TRAITS[0], ['x_star', 'x_wish']);
  assert.deepEqual(SIDE_TRAITS[3], ['x_haze', 'x_gold']);
  for (const x of ['x_sky', 'x_wish', 'x_star', 'x_gold']) {
    assert.ok(!Object.keys(MATERIALS).some(id => G.traitCands(id).includes(x)), x + ' が traitCands に出る');
  }
});

test('寄り道の抽選で、寄り道の地方の素材に寄り道特性が付く(src/game.js の rollTraits)', () => {
  // 決まった乱数列で rollTraits を呼ぶ。基本特性の抽選(0.99)は外れ、寄り道の
  // 抽選(0.1 < 0.22)は当たり、2つのうち後ろ(0.9)を選ぶ。
  const seq = [0.99, 0.1, 0.9];
  let i = 0;
  const rnd = () => seq[i++ % seq.length];
  assert.deepEqual(G.rollTraits(8, rnd, 0, 7, 'starsand'), ['x_sky'], '雲の浮き島で星砂に x_sky が付かない');
  // 寄り道でなければ、同じ乱数列でも寄り道特性は付かない
  i = 0;
  assert.ok(!G.rollTraits(8, rnd, 0, null, 'starsand').includes('x_sky'), '寄り道でないのに x_sky が付く');
  // ほかの地方の寄り道の抽選では、別の地方の特性になる
  i = 0;
  assert.deepEqual(G.rollTraits(1, rnd, 0, 0, 'saltpeter'), ['x_wish'], '星降り草原で硝石に x_wish が付かない');
  i = 0;
  assert.deepEqual(G.rollTraits(4, rnd, 0, 3, 'sandglass'), ['x_gold'], '蜃気楼の市跡で砂時計に x_gold が付かない');
});

test('寄り道特性の運び手は、その地方の採取表にある素材(道具なしでも採れるもの)', () => {
  // 雲の浮き島(7番)の採取表に星砂と太陽の種があり、星降り草原(0番)に硝石と
  // 夜の実、蜃気楼の市跡(3番)に砂時計とサボテンがある
  for (const [k, id] of [[7, 'starsand'], [7, 'sunseed'], [0, 'saltpeter'], [0, 'nightnut'], [0, 'mistcap'], [3, 'sandglass'], [3, 'cactus']]) {
    assert.ok(sideMats(k).has(id), `寄り道${k}番の採取表に ${id} がない`);
  }
  assert.ok(!sideMats(7).has('saltpeter'), '雲の浮き島の採取表に硝石がある');
  assert.ok(!sideMats(0).has('starsand'), '星降り草原の採取表に星砂がある');
  // 運び手は第9章までに採れる素材
  for (const id of ['starsand', 'saltpeter', 'nightnut', 'sandglass', 'mistcap']) {
    assert.ok(MATERIALS[id].tier <= 8, id + ' が第9章までに採れない');
  }
});

test('ヘルパーが寄り道特性の運び手を見つける', () => {
  assert.deepEqual(carrierFor(RECIPES.nova.rings[0], 'x_sky', 8).id, 'starsand', '星くず大花火の環0に x_sky の運び手がない');
  assert.deepEqual(carrierFor(RECIPES.nova.rings[1], 'x_sky', 8).id, 'starsand', '星くず大花火の環1に x_sky の運び手がない');
  assert.ok(carrierFor(RECIPES.nova.rings[0], 'x_wish', 8), 'x_wish の運び手がない');
  assert.ok(carrierFor(RECIPES.nova.rings[0], 'x_gold', 8), 'x_gold の運び手がない');
  assert.ok(carrierFor(RECIPES.nova.rings[0], 'x_star', 8), 'x_star の運び手がない');
  // 寄り道特性は周回特性(y_)とはちがう。周回特性の運び手は見つからない
  assert.equal(carrierFor(RECIPES.nova.rings[0], 'y_star', 8), null, 'y_star の運び手が見つかる');
});

// 第1・第2段階の具体的な配置。[環, 品, 特性] の列で比べる
const shape = placements => placements.map(p => [p.ring, p.item.id, [...p.item.traits]]);

test('第1・第2段階: u01 を付けた中間素材を作れる(原料から3段で作る)', () => {
  const fCases = [
    ['blackpowder', 'f01', [[0, 'saltpeter', ['p1']], [1, 'resin', ['d1']]]],
    ['blackpowder', 'f12', [[0, 'saltpeter', ['d1']], [1, 'nightnut', ['h1']]]],
  ];
  for (const [mid, f, expect] of fCases) {
    const c = craftWithTrait(mid, f, 8);
    assert.ok(c, mid + ' に ' + f + ' が付けられない');
    assert.deepEqual(c.item.traits, [f], mid + ' に ' + f + ' が付かない');
    assert.equal(c.steps.length, 0, mid + ' の第1段階が原料だけではない');
    assert.deepEqual(shape(c.placements), expect, mid + ' に ' + f + ' を付ける配置がちがう');
    assert.ok(c.evaluate.ready, mid + ' の調合ができない');
    assert.ok(c.evaluate.slots >= 1, mid + ' に特性の枠がない');
  }
  const c = craftWithTrait('blackpowder', 'u01', 8);
  assert.ok(c, '黒色火薬に u01 が付けられない');
  assert.deepEqual(c.item.traits, ['u01'], '黒色火薬に u01 が付かない');
  assert.deepEqual(c.steps.map(s => s.trait), ['f01', 'f12'], '黒色火薬に u01 を付ける第1段階がちがう');
  assert.equal(c.steps.length, 2, '黒色火薬の第1段階が2つではない');
  assert.deepEqual(shape(c.placements), [[0, 'blackpowder', ['f01']], [1, 'redberry', []], [2, 'blackpowder', ['f12']]], '黒色火薬に u01 を付ける配置がちがう');
  assert.ok(c.evaluate.ready, '調合ができない');
  assert.ok(c.evaluate.slots >= 1, '特性の枠がない');
});

test('z01 星の大釜の加護の3段階の経路: 検証器が中間素材に u01 を付けた経路を見つける', () => {
  const built = buildPlacements('nova', 'z01', 8);
  assert.ok(built, '星くず大花火に z01 の経路が見つからない');
  assert.deepEqual(built.steps.map(s => s.trait), ['f01', 'f12', 'u01'], '第1・第2段階の特性がちがう');
  assert.equal(built.steps.length, 3, '第1・第2段階が3つではない');
  assert.deepEqual(shape(built.placements), [[0, 'blackpowder', ['u01']], [1, 'starsand', ['x_sky']]], '星くず大花火に z01 を付ける配置がちがう');
  const checked = checkTrait('nova', 'z01', 8);
  assert.ok(checked?.ok, '星くず大花火に z01 が付けられない');
  assert.ok(checked.evaluate.ready, '調合ができない');
  assert.ok(checked.evaluate.pool.includes('z01'), 'z01 が調合の候補に出ない');
  assert.ok(checked.evaluate.traits.includes('z01'), 'z01 が選べない');
  assert.ok(checked.evaluate.slots >= 1, '特性の枠がない');
});

test('z01 星の大釜の加護の3段階の経路: 黒色火薬[u01]と星砂[x_sky]を星くず大花火の環に入れる', () => {
  const blackpowder = craftWithTrait('blackpowder', 'u01', 8);
  assert.ok(blackpowder, '第2段階の中間素材が作れない');
  const rec = RECIPES.nova;
  const placements = [
    { ring: 0, item: { uid: 1, id: blackpowder.item.id, q: blackpowder.item.q, traits: [...blackpowder.item.traits] } },
    { ring: 1, item: { uid: 2, id: 'starsand', q: 100, traits: ['x_sky'] } },
  ];
  assert.deepEqual(shape(placements), [[0, 'blackpowder', ['u01']], [1, 'starsand', ['x_sky']]], '星くず大花火の配置がちがう');
  assert.ok(fits(rec.rings[0], 'blackpowder') && fits(rec.rings[1], 'starsand'), '中間素材と星砂が環に入らない');
  const ev = evaluate('nova', placements, { cap: 999, chapter: 8, traits: ['z01'] });
  assert.ok(ev.ready, '調合ができない');
  assert.ok(ev.pool.includes('z01'), 'z01 が調合の候補に出ない: ' + ev.pool.join(','));
  assert.ok(ev.traits.includes('z01'), 'z01 が選べない');
  assert.ok(ev.slots >= 1, '特性の枠がない');
  const made = makeItem('nova', placements, { cap: 999, chapter: 8, traits: ['z01'] });
  assert.ok(made.traits.includes('z01'), '作った大花火に z01 が付かない');
});

test('第1・第2段階: u14・u15 を付けた中間素材を作れる(寄り道特性を第1段階で運ぶ)', () => {
  const fCases = [
    ['blackpowder', 'f05', [[0, 'coal', ['q1']], [1, 'redberry', []], [2, 'embertail', ['e1']]]],
    ['pearlpowder', 'f31', [[0, 'glassbloom', ['q2']], [1, 'saltpeter', ['x_star']]]],
  ];
  for (const [mid, f, expect] of fCases) {
    const c = craftWithTrait(mid, f, 8);
    assert.ok(c, mid + ' に ' + f + ' が付けられない');
    assert.deepEqual(c.item.traits, [f], mid + ' に ' + f + ' が付かない');
    assert.equal(c.steps.length, 0, mid + ' の第1段階が原料だけではない');
    assert.deepEqual(shape(c.placements), expect, mid + ' に ' + f + ' を付ける配置がちがう');
    assert.ok(c.evaluate.ready, mid + ' の調合ができない');
    assert.ok(c.evaluate.slots >= 1, mid + ' に特性の枠がない');
  }
  const uCases = [
    ['blackpowder', 'u14', ['f05'], [[0, 'blackpowder', ['f05']], [1, 'nightnut', ['x_wish']]]],
    ['pearlpowder', 'u15', ['f31'], [[0, 'pearlpowder', ['f31']], [1, 'sandglass', ['x_gold']]]],
  ];
  for (const [mid, u, steps, expect] of uCases) {
    const c = craftWithTrait(mid, u, 8);
    assert.ok(c, mid + ' に ' + u + ' が付けられない');
    assert.deepEqual(c.item.traits, [u], mid + ' に ' + u + ' が付かない');
    assert.deepEqual(c.steps.map(s => s.trait), steps, mid + ' に ' + u + ' を付ける第1段階がちがう');
    assert.equal(c.steps.length, 1, mid + ' の第1段階が1つではない');
    assert.deepEqual(shape(c.placements), expect, mid + ' に ' + u + ' を付ける配置がちがう');
    assert.ok(c.evaluate.ready, mid + ' の調合ができない');
    assert.ok(c.evaluate.slots >= 1, mid + ' に特性の枠がない');
  }
});

test('z04 星降りの宝庫の3段階の経路: 検証器が中間素材に u14・u15 を付けた経路を見つける', () => {
  const built = buildPlacements('nova', 'z04', 8);
  assert.ok(built, '星くず大花火に z04 の経路が見つからない');
  assert.deepEqual(built.steps.map(s => s.trait), ['f05', 'u14', 'f31', 'u15'], '第1・第2段階の特性がちがう');
  assert.equal(built.steps.length, 4, '第1・第2段階が4つではない');
  assert.deepEqual(shape(built.placements), [[0, 'blackpowder', ['u14']], [1, 'pearlpowder', ['u15']]], '星くず大花火に z04 を付ける配置がちがう');
  const checked = checkTrait('nova', 'z04', 8);
  assert.ok(checked?.ok, '星くず大花火に z04 が付けられない');
  assert.ok(checked.evaluate.ready, '調合ができない');
  assert.ok(checked.evaluate.pool.includes('z04'), 'z04 が調合の候補に出ない');
  assert.ok(checked.evaluate.traits.includes('z04'), 'z04 が選べない');
  assert.ok(checked.evaluate.slots >= 1, '特性の枠がない');
});

test('z04 星降りの宝庫の3段階の経路: 黒色火薬[u14]と真珠粉[u15]を星くず大花火の環に入れる', () => {
  const blackpowder = craftWithTrait('blackpowder', 'u14', 8);
  const pearlpowder = craftWithTrait('pearlpowder', 'u15', 8);
  assert.ok(blackpowder && pearlpowder, '第2段階の中間素材が作れない');
  const rec = RECIPES.nova;
  const placements = [
    { ring: 0, item: { uid: 1, id: blackpowder.item.id, q: blackpowder.item.q, traits: [...blackpowder.item.traits] } },
    { ring: 1, item: { uid: 2, id: pearlpowder.item.id, q: pearlpowder.item.q, traits: [...pearlpowder.item.traits] } },
  ];
  assert.deepEqual(shape(placements), [[0, 'blackpowder', ['u14']], [1, 'pearlpowder', ['u15']]], '星くず大花火の配置がちがう');
  assert.ok(fits(rec.rings[0], 'blackpowder') && fits(rec.rings[1], 'pearlpowder'), '中間素材が環に入らない');
  const ev = evaluate('nova', placements, { cap: 999, chapter: 8, traits: ['z04'] });
  assert.ok(ev.ready, '調合ができない');
  assert.ok(ev.pool.includes('z04'), 'z04 が調合の候補に出ない: ' + ev.pool.join(','));
  assert.ok(ev.traits.includes('z04'), 'z04 が選べない');
  assert.ok(ev.slots >= 1, '特性の枠がない');
  const made = makeItem('nova', placements, { cap: 999, chapter: 8, traits: ['z04'] });
  assert.ok(made.traits.includes('z04'), '作った大花火に z04 が付かない');
});

test('第8章では z01・z04 は付かない(章の制限)', () => {
  // u01・u14・u15 は第8章でも作れるが、z01・z04 は第9章からでないと候補に出ない
  assert.ok(craftWithTrait('blackpowder', 'u01', 7), '黒色火薬に u01 が第8章で付けられない');
  assert.ok(craftWithTrait('blackpowder', 'u14', 7), '黒色火薬に u14 が第8章で付けられない');
  assert.ok(craftWithTrait('pearlpowder', 'u15', 7), '真珠粉に u15 が第8章で付けられない');
  for (const [item, z] of [['nova', 'z01'], ['nova', 'z04']]) {
    const built = buildPlacements(item, z, 8);
    assert.ok(built, item + ' に ' + z + ' の経路が見つからない');
    const ev = evaluate(item, built.placements, { cap: 999, chapter: 7, traits: [z] });
    assert.ok(!ev.pool.includes(z), '第8章で ' + z + ' が候補に出る');
    assert.ok(!ev.traits.includes(z), '第8章で ' + z + ' が選べる');
  }
});

console.log(`test78_traits: ${n} tests passed`);
