// tests/test77_traits.mjs — z 系の最上位合成特性の3段階の経路の検証
// tests/trait_check.mjs の検証器(共有ヘルパー)が、z 系の最上位合成特性を
// 実調合で付けられることを確かめる。ゲーム本体の規則(src/)は変えない。
//
// 背景: test76 の2段階の行き方(中間素材に融合特性を付けて作り、最終品の
// 環に入れる)をもう一段伸ばす。z 系の親は u 系の融合特性なので、まず
// 中間素材に f を付け(第1段階)、それを環に入れて u を付けた中間素材を
// 作り(第2段階)、それを最終品の環に入れる(第3段階)。fuse は推移的に
// 働くので、u の親の f がそろえば u が、u がそろえば z が候補に出る。
//
// 確かめる具体的な経路(第9章 ch=8):
// - z02 四元の王(u03 相克の大釜 + u04 天変地異)→ 星くず大花火(nova)
//   第1段階: 黒色火薬に f14 を付ける(環0 氷塩[b2]・環1 s6_1[uf2])、
//   黒色火薬に f15 を付ける(環0 氷塩[b2]・環1 赤い実・環3 g7_1[ui2])、
//   真珠粉に f16 を付ける(環0 硝子の花[b2]・環1 火打石・環4 g5_0[ub2])、
//   黒色火薬に f17 を付ける(環0 氷塩[b2]・環1 赤い実・環3 g4_5[uw2])。
//   第2段階: 黒色火薬に u03 を付ける(環0 黒色火薬[f14]・環1 赤い実・
//   環2 黒色火薬[f15])、真珠粉に u04 を付ける(環0 真珠粉[f16]・
//   環1 黒色火薬[f17])。第3段階: 星くず大花火の環0(粉)に黒色火薬[u03]、
//   環1(宝石)に真珠粉[u04]を入れる。
// - z03 不滅の刃(u02 星喰らいの刃 + u05 金剛不壊)→ 暁の星杖(staff3)
//   第1段階: 地金に f13 を付ける(環0 g6_5[k2]・環1 砂時計[p2])、
//   地金に f21 を付ける(環0 g3_0[bs1]・環1 硫黄[br1])、
//   地金に f18 を付ける(環0 青鉄[d2]・環1 火打石・環4 s5_0[t2])、
//   黒色火薬に f26 を付ける(環0 硝石[gu1]・環1 太陽の種[df2])。
//   第2段階: 星鋼に u02 を付ける(環0 地金[f13]・環1 地金[f21])、
//   地金に u05 を付ける(環0 地金[f18]・環1 黒色火薬[f26])。
//   第3段階: 暁の星杖の環0(星鋼)に星鋼[u02]、環1(地金)に地金[u05]を入れる。
// z01 と z04 は寄り道特性を運ぶ必要があり、このファイルの時点では検証できない。
// 寄り道特性の運び手をヘルパーが扱えるようになったため、実調合の検証は
// test78_traits.mjs にある。末尾のテストはその橋渡し。
// node tests/test77_traits.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES, MATERIALS, TRAITS, fuse } from '../src/data.js';
import { evaluate, fits, makeItem } from '../src/alchemy.js';
import { craftWithTrait, buildPlacements, checkTrait, carrierFor, carries, matIds } from './trait_check.mjs';

let n = 0;
const test = (name, fn) => { fn(); n++; };

test('z02・z03 は第9章から解ける最上位の合成特性で、親は u 系の融合特性', () => {
  assert.equal(TRAITS.z02.name, '四元の王');
  assert.deepEqual(TRAITS.z02.from, ['u03', 'u04']);
  assert.equal(TRAITS.z02.ch, 8, 'z02 は第9章から');
  assert.equal(TRAITS.z02.rank, 6);
  assert.deepEqual(TRAITS.z02.eff, { itemUp: 80, upFire: 45, upIce: 45, upBolt: 45, upWind: 45 });
  assert.equal(TRAITS.z03.name, '不滅の刃');
  assert.deepEqual(TRAITS.z03.from, ['u02', 'u05']);
  assert.equal(TRAITS.z03.ch, 8, 'z03 は第9章から');
  assert.equal(TRAITS.z03.rank, 6);
  assert.deepEqual(TRAITS.z03.eff, { atkP: 30, defP: 30, critDmg: 40, guardUp: 30 });
  for (const u of ['u02', 'u03', 'u04', 'u05']) assert.equal(TRAITS[u].ch, 6, u + ' は第7章から');
  assert.equal(TRAITS.f21.ch, 2, 'f21 は第3章から');
  for (const f of ['f13', 'f14', 'f15', 'f16', 'f17', 'f18', 'f26']) assert.equal(TRAITS[f].ch, 4, f + ' は第5章から');
  assert.ok(fuse(['u03', 'u04'], 8).includes('z02'), '第9章で u03+u04 から z02 が生まれる');
  assert.ok(!fuse(['u03', 'u04'], 7).includes('z02'), '第8章では z02 は生まれない');
  assert.ok(fuse(['u02', 'u05'], 8).includes('z03'), '第9章で u02+u05 から z03 が生まれる');
  assert.ok(!fuse(['u02', 'u05'], 7).includes('z03'), '第8章では z03 は生まれない');
});

test('u 系の融合特性は採取素材には付かない(だから環に直接入れられない)', () => {
  for (const u of ['u02', 'u03', 'u04', 'u05']) {
    assert.ok(!Object.keys(MATERIALS).some(id => G.traitCands(id).includes(u)), u + ' を運ぶ採取素材がある');
  }
});

// 旧来の検証器との対照は、共有ヘルパーへの移行にあたり削除した。
// 旧来の検証器は親を直接運ぶものしか探さず、z の親の u を環に入れる
// 経路が見つからなかった。同じ意図を共有ヘルパーだけで確かめる:
// u は採取素材には付かず、どの環にも直接は入らない。
// 運び手になるのは、その u を付けて作った中間素材だけ。
// だから z02・z03 の経路は、u を直接運ぶものだけでは見つからず、
// 中間素材に u を付けて作る3段階の経路が要る。
// 注意: u の運び手の中間素材は、それ自体が2段階で作られる。
// craftWithTrait で u を付けるとき、第1段階で親の f を付けた中間素材を
// 2つ使うので、運び手の crafted.steps は f が2つ(長さ0ではない)。
// その f を付けた中間素材は原料だけで作るので、steps の中身は f だけ。
test('z02・z03 の経路は、u を直接運ぶものだけでは見つからず、中間素材に u を付けて作る3段階の経路が要る', () => {
  for (const [item, z] of [['nova', 'z02'], ['staff3', 'z03']]) {
    for (const u of TRAITS[z].from) {
      for (let i = 0; i < RECIPES[item].rings.length; i++) {
        const ring = RECIPES[item].rings[i];
        // 採取素材は u を運べない(どの環にも直接は入らない)
        assert.equal(matIds.find(([id]) => fits(ring, id) && carries(id, u, 8)), undefined, `${item} の環${i}に ${u} を運ぶ採取素材がある`);
        // 運び手になるのは、その u を付けて作った中間素材だけ
        const c = carrierFor(ring, u, 8);
        if (c) {
          assert.ok(c.crafted, `${item} の環${i}の ${u} の運び手が作った中間素材ではない`);
          assert.equal(RECIPES[c.id]?.kind, 'material', `${item} の環${i}の ${u} の運び手が中間素材ではない`);
          // u を付ける第2段階では、親の f を付けた中間素材を2つ使う
          assert.deepEqual(c.crafted.steps.map(s => s.trait), [...TRAITS[u].from], `${item} の環${i}の ${u} の運び手を作る第1段階がちがう`);
          assert.equal(c.crafted.steps.length, 2, `${item} の環${i}の ${u} の運び手を作る第1段階が2つではない`);
        }
      }
    }
    // 3段階の経路だけが見つかる(第1段階で親の f を付けた中間素材が4つ、
    // 第2段階で u を付けた中間素材が2つ。第1段階の f は各 u の親の順)
    const built = buildPlacements(item, z, 8);
    assert.ok(built, item + ' に ' + z + ' の経路が見つからない');
    assert.deepEqual(built.steps.map(s => s.trait), TRAITS[z].from.flatMap(u => [...TRAITS[u].from, u]), '第1・第2段階の特性がちがう');
    assert.equal(built.steps.length, 6, '第1・第2段階が6つではない');
    const carriers = built.placements.filter(p => TRAITS[z].from.some(u => p.item.traits.includes(u)));
    assert.equal(carriers.length, 2, 'u を運ぶ品が2つではない');
    assert.ok(carriers.every(p => RECIPES[p.item.id]?.kind === 'material'), 'u を運ぶ品が中間素材ではない');
  }
});

// 第1・第2段階の具体的な配置。[環, 品, 特性] の列で比べる
const shape = placements => placements.map(p => [p.ring, p.item.id, [...p.item.traits]]);
test('第1・第2段階: u03・u04 を付けた中間素材を作れる(原料から3段で作る)', () => {
  const fCases = [
    ['blackpowder', 'f14', [[0, 'glaciersalt', ['b2']], [1, 's6_1', ['uf2']]]],
    ['blackpowder', 'f15', [[0, 'glaciersalt', ['b2']], [1, 'redberry', []], [3, 'g7_1', ['ui2']]]],
    ['pearlpowder', 'f16', [[0, 'glassbloom', ['b2']], [1, 'flint', []], [4, 'g5_0', ['ub2']]]],
    ['blackpowder', 'f17', [[0, 'glaciersalt', ['b2']], [1, 'redberry', []], [3, 'g4_5', ['uw2']]]],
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
    ['blackpowder', 'u03', ['f14', 'f15'], [[0, 'blackpowder', ['f14']], [1, 'redberry', []], [2, 'blackpowder', ['f15']]]],
    ['pearlpowder', 'u04', ['f16', 'f17'], [[0, 'pearlpowder', ['f16']], [1, 'blackpowder', ['f17']]]],
  ];
  for (const [mid, u, steps, expect] of uCases) {
    const c = craftWithTrait(mid, u, 8);
    assert.ok(c, mid + ' に ' + u + ' が付けられない');
    assert.deepEqual(c.item.traits, [u], mid + ' に ' + u + ' が付かない');
    assert.deepEqual(c.steps.map(s => s.trait), steps, mid + ' に ' + u + ' を付ける第1段階がちがう');
    assert.equal(c.steps.length, 2, mid + ' の第1段階が2つではない');
    assert.deepEqual(shape(c.placements), expect, mid + ' に ' + u + ' を付ける配置がちがう');
    assert.ok(c.evaluate.ready, mid + ' の調合ができない');
    assert.ok(c.evaluate.slots >= 1, mid + ' に特性の枠がない');
  }
});

test('z02 四元の王の3段階の経路: 検証器が中間素材に u を付けた経路を見つける', () => {
  const built = buildPlacements('nova', 'z02', 8);
  assert.ok(built, '星くず大花火に z02 の経路が見つからない');
  assert.deepEqual(built.steps.map(s => s.trait), ['f14', 'f15', 'u03', 'f16', 'f17', 'u04'], '第1・第2段階の特性がちがう');
  assert.equal(built.steps.length, 6, '第1・第2段階が6つではない');
  const carriers = built.placements.filter(p => p.item.traits.includes('u03') || p.item.traits.includes('u04'));
  assert.equal(carriers.length, 2, 'u を運ぶ品が2つではない');
  assert.ok(carriers.every(p => RECIPES[p.item.id]?.kind === 'material'), 'u を運ぶ品が中間素材ではない');
  const checked = checkTrait('nova', 'z02', 8);
  assert.ok(checked?.ok, '星くず大花火に z02 が付けられない');
  assert.ok(checked.evaluate.ready, '調合ができない');
  assert.ok(checked.evaluate.pool.includes('z02'), 'z02 が調合の候補に出ない');
  assert.ok(checked.evaluate.traits.includes('z02'), 'z02 が選べない');
  assert.ok(checked.evaluate.slots >= 1, '特性の枠がない');
});

test('z02 四元の王の3段階の経路: 黒色火薬[u03]と真珠粉[u04]を星くず大花火の環に入れる', () => {
  const blackpowder = craftWithTrait('blackpowder', 'u03', 8);
  const pearlpowder = craftWithTrait('pearlpowder', 'u04', 8);
  assert.ok(blackpowder && pearlpowder, '第2段階の中間素材が作れない');
  const rec = RECIPES.nova;
  const placements = [
    { ring: 0, item: { uid: 1, id: blackpowder.item.id, q: blackpowder.item.q, traits: [...blackpowder.item.traits] } },
    { ring: 1, item: { uid: 2, id: pearlpowder.item.id, q: pearlpowder.item.q, traits: [...pearlpowder.item.traits] } },
  ];
  assert.deepEqual(shape(placements), [[0, 'blackpowder', ['u03']], [1, 'pearlpowder', ['u04']]], '星くず大花火の配置がちがう');
  assert.ok(fits(rec.rings[0], 'blackpowder') && fits(rec.rings[1], 'pearlpowder'), '中間素材が環に入らない');
  const ev = evaluate('nova', placements, { cap: 999, chapter: 8, traits: ['z02'] });
  assert.ok(ev.ready, '調合ができない');
  assert.ok(ev.pool.includes('z02'), 'z02 が調合の候補に出ない: ' + ev.pool.join(','));
  assert.ok(ev.traits.includes('z02'), 'z02 が選べない');
  assert.ok(ev.slots >= 1, '特性の枠がない');
  const made = makeItem('nova', placements, { cap: 999, chapter: 8, traits: ['z02'] });
  assert.ok(made.traits.includes('z02'), '作った大花火に z02 が付かない');
});

test('第1・第2段階: u02・u05 を付けた中間素材を作れる(原料から3段で作る)', () => {
  const fCases = [
    ['ingot', 'f13', [[0, 'g6_5', ['k2']], [1, 'sandglass', ['p2']]]],
    ['ingot', 'f21', [[0, 'g3_0', ['bs1']], [1, 'sulfur', ['br1']]]],
    ['ingot', 'f18', [[0, 'bluiron', ['d2']], [1, 'flint', []], [4, 's5_0', ['t2']]]],
    ['blackpowder', 'f26', [[0, 'saltpeter', ['gu1']], [1, 'sunseed', ['df2']]]],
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
    ['starsteel', 'u02', ['f13', 'f21'], [[0, 'ingot', ['f13']], [1, 'ingot', ['f21']]]],
    ['ingot', 'u05', ['f18', 'f26'], [[0, 'ingot', ['f18']], [1, 'blackpowder', ['f26']]]],
  ];
  for (const [mid, u, steps, expect] of uCases) {
    const c = craftWithTrait(mid, u, 8);
    assert.ok(c, mid + ' に ' + u + ' が付けられない');
    assert.deepEqual(c.item.traits, [u], mid + ' に ' + u + ' が付かない');
    assert.deepEqual(c.steps.map(s => s.trait), steps, mid + ' に ' + u + ' を付ける第1段階がちがう');
    assert.equal(c.steps.length, 2, mid + ' の第1段階が2つではない');
    assert.deepEqual(shape(c.placements), expect, mid + ' に ' + u + ' を付ける配置がちがう');
    assert.ok(c.evaluate.ready, mid + ' の調合ができない');
    assert.ok(c.evaluate.slots >= 1, mid + ' に特性の枠がない');
  }
});

test('z03 不滅の刃の3段階の経路: 検証器が中間素材に u を付けた経路を見つける', () => {
  const built = buildPlacements('staff3', 'z03', 8);
  assert.ok(built, '暁の星杖に z03 の経路が見つからない');
  assert.deepEqual(built.steps.map(s => s.trait), ['f13', 'f21', 'u02', 'f18', 'f26', 'u05'], '第1・第2段階の特性がちがう');
  assert.equal(built.steps.length, 6, '第1・第2段階が6つではない');
  const carriers = built.placements.filter(p => p.item.traits.includes('u02') || p.item.traits.includes('u05'));
  assert.equal(carriers.length, 2, 'u を運ぶ品が2つではない');
  assert.ok(carriers.every(p => RECIPES[p.item.id]?.kind === 'material'), 'u を運ぶ品が中間素材ではない');
  const checked = checkTrait('staff3', 'z03', 8);
  assert.ok(checked?.ok, '暁の星杖に z03 が付けられない');
  assert.ok(checked.evaluate.ready, '調合ができない');
  assert.ok(checked.evaluate.pool.includes('z03'), 'z03 が調合の候補に出ない');
  assert.ok(checked.evaluate.traits.includes('z03'), 'z03 が選べない');
  assert.ok(checked.evaluate.slots >= 1, '特性の枠がない');
});

test('z03 不滅の刃の3段階の経路: 星鋼[u02]と地金[u05]を暁の星杖の環に入れる', () => {
  const starsteel = craftWithTrait('starsteel', 'u02', 8);
  const ingot = craftWithTrait('ingot', 'u05', 8);
  assert.ok(starsteel && ingot, '第2段階の中間素材が作れない');
  const rec = RECIPES.staff3;
  const placements = [
    { ring: 0, item: { uid: 1, id: starsteel.item.id, q: starsteel.item.q, traits: [...starsteel.item.traits] } },
    { ring: 1, item: { uid: 2, id: ingot.item.id, q: ingot.item.q, traits: [...ingot.item.traits] } },
  ];
  assert.deepEqual(shape(placements), [[0, 'starsteel', ['u02']], [1, 'ingot', ['u05']]], '暁の星杖の配置がちがう');
  assert.ok(fits(rec.rings[0], 'starsteel') && fits(rec.rings[1], 'ingot'), '中間素材が環に入らない');
  const ev = evaluate('staff3', placements, { cap: 999, chapter: 8, traits: ['z03'] });
  assert.ok(ev.ready, '調合ができない');
  assert.ok(ev.pool.includes('z03'), 'z03 が調合の候補に出ない: ' + ev.pool.join(','));
  assert.ok(ev.traits.includes('z03'), 'z03 が選べない');
  assert.ok(ev.slots >= 1, '特性の枠がない');
  const made = makeItem('staff3', placements, { cap: 999, chapter: 8, traits: ['z03'] });
  assert.ok(made.traits.includes('z03'), '作った星杖に z03 が付かない');
});

test('第8章では z02・z03 は付かない(章の制限)', () => {
  // u03・u02 は第8章でも作れるが、z02・z03 は第9章からでないと候補に出ない
  // (星鋼は tier 8 なので第8章では作れず、地金で u02 を作る)
  assert.ok(craftWithTrait('blackpowder', 'u03', 7), '黒色火薬に u03 が第8章で付けられない');
  assert.ok(craftWithTrait('ingot', 'u02', 7), '地金に u02 が第8章で付けられない');
  for (const [item, z] of [['nova', 'z02'], ['staff3', 'z03']]) {
    const built = buildPlacements(item, z, 8);
    assert.ok(built, item + ' に ' + z + ' の経路が見つからない');
    const ev = evaluate(item, built.placements, { cap: 999, chapter: 7, traits: [z] });
    assert.ok(!ev.pool.includes(z), '第8章で ' + z + ' が候補に出る');
    assert.ok(!ev.traits.includes(z), '第8章で ' + z + ' が選べる');
  }
});

test('z01・z04 は寄り道特性の運び手で検証できるようになった(ヘルパーの拡張)', () => {
  // 合成の規則そのものはある。第9章なら u01+x_sky から z01、u14+u15 から z04 が生まれる。
  assert.ok(fuse(['u01', 'x_sky'], 8).includes('z01'), '第9章で u01+x_sky から z01 が生まれない');
  assert.ok(fuse(['u14', 'u15'], 8).includes('z04'), '第9章で u14+u15 から z04 が生まれない');
  // 以前は寄り道特性(x_sky・x_wish・x_gold)が採取素材の traitCands には決して
  // 出ないため、このヘルパーは寄り道特性の運び手を作れず、carrierFor は null を
  // 返していた。いまは寄り道特性の運び手を扱えるようになった(寄り道の地方の
  // 採取表にある素材を、寄り道の抽選で付いた素材として直接使う。詳しくは
  // tests/trait_check.mjs と tests/test78_traits.mjs)。だから下の経路が見つかる。
  for (const x of ['x_sky', 'x_wish', 'x_gold']) {
    assert.ok(!Object.keys(MATERIALS).some(id => G.traitCands(id).includes(x)), x + ' を運ぶ採取素材がある');
    assert.ok(carrierFor(RECIPES.nova.rings[0], x, 8), x + ' の運び手が見つからない');
  }
  // z01: u01 自体は中間素材に付けられ、もう一人の親 x_sky も星砂で環に入れられる。
  assert.ok(craftWithTrait('neutral', 'u01', 8), '中間素材に u01 が付けられない');
  assert.ok(buildPlacements('nova', 'z01', 8), '星くず大花火に z01 の経路が見つからない');
  // z04: 親の u14・u15 はともに寄り道特性を親に持つが、第1段階で寄り道特性を
  // 運べるようになったので作れる。実調合の検証は test78_traits.mjs。
  assert.ok(craftWithTrait('neutral', 'u14', 8), '中間素材に u14 が付けられない');
  assert.ok(craftWithTrait('neutral', 'u15', 8), '中間素材に u15 が付けられない');
  assert.ok(buildPlacements('nova', 'z04', 8), '星くず大花火に z04 の経路が見つからない');
});

console.log(`test77_traits: ${n} tests passed`);
