// tests/test76_traits.mjs — u 系の上位合成特性の2段階の経路の検証
// tests/trait_check.mjs の検証器(共有ヘルパー)が、u 系の上位合成特性を
// 実調合で付けられることを確かめる。ゲーム本体の規則(src/)は変えない。
//
// 背景: test72/test74 の検証器は、親の特性を環に直接入れる方法しかない。
// 採取素材の traitCands には融合特性が決して付かないので、u 系の親である
// 融合特性(f18・f26 など)を環に入れる経路が見つからない。
// 2段階の行き方: まず中間素材に融合特性を付けて作り(第1段階)、
// その中間素材を最終品の環に入れる(第2段階)。fuse は推移的に働くので、
// u の親の f がそろえば u が候補に出る。
//
// 確かめる具体的な経路(第7章 ch=6):
// - u05 金剛不壊(f18 鉄のいばら + f26 城塞)→ 鎖編みの胴
//   第1段階: ぬくもり油に f18 を付ける(環1 冬いちご[d2]・環3 雪の下草[t2]、
//   環0 は木の実油の埋め草)。響き核に f26 を付ける(環0 虹の欠片[df2]・
//   環1 火の尾[gu1])。第2段階: 鎖編みの胴の環4(油)にぬくもり油[f18]、
//   環2(核)に響き核[f26]を入れる(環0・環1 は鉄糸の織物・鍛え合金の埋め草)。
// - u06 不死鳥(f19 不屈の命 + f28 聖なる手当て)→ 歯車の護符
//   第1段階: 響き核に f19 を付ける(環0 硝子の花[h2]・環1 影の灰[re1])。
//   霜鍛え鋼に f28 を付ける(環0 鏡の剣片[c2]・環2 影の灰[re2]、
//   環1 は鍛え合金の埋め草)。第2段階: 歯車の護符の環0(延べ)に霜鍛え鋼[f28]、
//   環1(核)に響き核[f19]を入れる。
// なお、祖父母の基本特性を中間素材に付けて最終品の環に入れる行き方も、
// 品によってはある(例: 鎖編みの胴に u05 を付けるのに鉄糸の織物[d2]・
// 鍛え合金[t2]・岩の核[gu1]・木の実油[df2])。このテストはその行き方は
// 扱わず、2段階の行き方(中間素材に融合特性を付ける)を確かめる。
// node tests/test76_traits.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES, MATERIALS, TRAITS, fuse } from '../src/data.js';
import { evaluate, fits, makeItem } from '../src/alchemy.js';
import { craftWithTrait, buildPlacements, checkTrait, makeWithTrait, fillerFor, matIds, carries, carrierFor } from './trait_check.mjs';

let n = 0;
const test = (name, fn) => { fn(); n++; };

test('u05・u06 は第7章から解ける上位の合成特性で、親は融合特性', () => {
  assert.equal(TRAITS.u05.name, '金剛不壊');
  assert.deepEqual(TRAITS.u05.from, ['f18', 'f26']);
  assert.equal(TRAITS.u05.ch, 6, 'u05 は第7章から');
  assert.equal(TRAITS.u05.rank, 5);
  assert.deepEqual(TRAITS.u05.eff, { defP: 40, guardUp: 40, thorns: 35 });
  assert.equal(TRAITS.u06.name, '不死鳥');
  assert.deepEqual(TRAITS.u06.from, ['f19', 'f28']);
  assert.equal(TRAITS.u06.ch, 6, 'u06 は第7章から');
  assert.equal(TRAITS.u06.rank, 5);
  assert.deepEqual(TRAITS.u06.eff, { hpP: 40, regenE: 7, healUp: 40 });
  for (const f of ['f18', 'f26', 'f19', 'f28']) assert.equal(TRAITS[f].ch, 4, f + ' は第5章から');
  assert.ok(fuse(['f18', 'f26'], 6).includes('u05'), '第7章で f18+f26 から u05 が生まれる');
  assert.ok(!fuse(['f18', 'f26'], 5).includes('u05'), '第6章では u05 は生まれない');
  assert.ok(fuse(['f19', 'f28'], 6).includes('u06'), '第7章で f19+f28 から u06 が生まれる');
  assert.ok(!fuse(['f19', 'f28'], 5).includes('u06'), '第6章では u06 は生まれない');
});

test('融合特性は採取素材には付かない(だから環に直接入れられない)', () => {
  for (const id of Object.keys(MATERIALS)) {
    for (const t of G.traitCands(id)) assert.ok(!TRAITS[t].from, id + ' の traitCands に融合特性 ' + t + ' がある');
  }
  for (const f of ['f18', 'f26', 'f19', 'f28']) {
    assert.ok(!Object.keys(MATERIALS).some(id => G.traitCands(id).includes(f)), f + ' を運ぶ採取素材がある');
  }
});

// 旧来の検証器との対照は、共有ヘルパーへの移行にあたり削除した。
// 旧来の検証器は親を直接運ぶものしか探さず、融合特性の親を環に入れる
// 経路が見つからなかった。同じ意図を共有ヘルパーだけで確かめる:
// 融合特性の親は採取素材には付かず、どの環にも直接は入らない。
// 運び手になるのは、その特性を付けて作った中間素材だけ。
// だから u05・u06 の経路は、基本特性の運び手だけでは見つからず、
// 中間素材で作る2段階の経路が要る。
test('u05・u06 の経路は、基本特性の運び手だけでは見つからず、中間素材で作る2段階の経路が要る', () => {
  for (const [item, u] of [['chainmail', 'u05'], ['gearcharm', 'u06']]) {
    for (const f of TRAITS[u].from) {
      for (let i = 0; i < RECIPES[item].rings.length; i++) {
        const ring = RECIPES[item].rings[i];
        // 採取素材は融合特性の親を運べない(どの環にも直接は入らない)
        assert.equal(matIds.find(([id]) => fits(ring, id) && carries(id, f, 6)), undefined, `${item} の環${i}に ${f} を運ぶ採取素材がある`);
        // 運び手になるのは、その特性を付けて作った中間素材だけ
        const c = carrierFor(ring, f, 6);
        if (c) {
          assert.ok(c.crafted, `${item} の環${i}の ${f} の運び手が作った中間素材ではない`);
          assert.equal(RECIPES[c.id]?.kind, 'material', `${item} の環${i}の ${f} の運び手が中間素材ではない`);
        }
      }
    }
    // 2段階の経路だけが見つかる(第1段階で親の融合特性を付けた中間素材が2つ)
    const built = buildPlacements(item, u, 6);
    assert.ok(built, item + ' に ' + u + ' の経路が見つからない');
    assert.deepEqual(built.steps.map(s => s.trait), [...TRAITS[u].from], '第1段階の特性がちがう');
    assert.equal(built.steps.length, 2, '第1段階が2つではない');
    const carriers = built.placements.filter(p => TRAITS[u].from.some(f => p.item.traits.includes(f)));
    assert.equal(carriers.length, 2, '融合特性を運ぶ品が2つではない');
    assert.ok(carriers.every(p => RECIPES[p.item.id]?.kind === 'material'), '融合特性を運ぶ品が中間素材ではない');
  }
});

// 第1段階の具体的な配置。[環, 品, 特性] の列で比べる
const shape = placements => placements.map(p => [p.ring, p.item.id, [...p.item.traits]]);
test('第1段階: 中間素材に融合特性を付けて作れる(原料だけで作る)', () => {
  const cases = [
    ['warmoil', 'f18', [[0, 'oil', []], [1, 'winterberry', ['d2']], [3, 'iceherb', ['t2']]]],
    ['resonator', 'f26', [[0, 'prism', ['df2']], [1, 'embertail', ['gu1']]]],
    ['resonator', 'f19', [[0, 'glassbloom', ['h2']], [1, 'wraithash', ['re1']]]],
    ['snowsteel', 'f28', [[0, 'd_mknight', ['c2']], [1, 'ingot', []], [2, 'wraithash', ['re2']]]],
  ];
  for (const [mid, f, expect] of cases) {
    const c = craftWithTrait(mid, f, 6);
    assert.ok(c, mid + ' に ' + f + ' が付けられない');
    assert.deepEqual(c.item.traits, [f], mid + ' に ' + f + ' が付かない');
    assert.equal(c.steps.length, 0, mid + ' の第1段階が原料だけではない');
    assert.deepEqual(shape(c.placements), expect, mid + ' に ' + f + ' を付ける配置がちがう');
    assert.ok(c.evaluate.ready, mid + ' の調合ができない');
    assert.ok(c.evaluate.slots >= 1, mid + ' に特性の枠がない');
  }
});

test('u05 金剛不壊の2段階の経路: 検証器が中間素材に融合特性を付けた経路を見つける', () => {
  const built = buildPlacements('chainmail', 'u05', 6);
  assert.ok(built, '鎖編みの胴に u05 の経路が見つからない');
  assert.deepEqual(built.steps.map(s => s.trait), ['f18', 'f26'], '第1段階の特性がちがう');
  assert.equal(built.steps.length, 2, '第1段階が2つではない');
  const carriers = built.placements.filter(p => p.item.traits.includes('f18') || p.item.traits.includes('f26'));
  assert.equal(carriers.length, 2, '融合特性を運ぶ品が2つではない');
  assert.ok(carriers.every(p => RECIPES[p.item.id]?.kind === 'material'), '融合特性を運ぶ品が中間素材ではない');
  const checked = checkTrait('chainmail', 'u05', 6);
  assert.ok(checked?.ok, '鎖編みの胴に u05 が付けられない');
  assert.ok(checked.evaluate.ready, '調合ができない');
  assert.ok(checked.evaluate.pool.includes('u05'), 'u05 が調合の候補に出ない');
  assert.ok(checked.evaluate.traits.includes('u05'), 'u05 が選べない');
  assert.ok(checked.evaluate.slots >= 1, '特性の枠がない');
});

test('u05 金剛不壊の2段階の経路: ぬくもり油[f18]と響き核[f26]を鎖編みの胴の環に入れる', () => {
  const warmoil = craftWithTrait('warmoil', 'f18', 6);
  const resonator = craftWithTrait('resonator', 'f26', 6);
  assert.ok(warmoil && resonator, '第1段階の中間素材が作れない');
  const rec = RECIPES.chainmail;
  const placements = [
    { ring: 0, item: { uid: 1, id: fillerFor(rec.rings[0], 6).id, q: 100, traits: [] } },
    { ring: 1, item: { uid: 2, id: fillerFor(rec.rings[1], 6).id, q: 100, traits: [] } },
    { ring: 2, item: { uid: 3, id: resonator.item.id, q: resonator.item.q, traits: [...resonator.item.traits] } },
    { ring: 4, item: { uid: 4, id: warmoil.item.id, q: warmoil.item.q, traits: [...warmoil.item.traits] } },
  ];
  assert.deepEqual(shape(placements), [[0, 'steelcloth', []], [1, 'ingot', []], [2, 'resonator', ['f26']], [4, 'warmoil', ['f18']]], '鎖編みの胴の配置がちがう');
  const ev = evaluate('chainmail', placements, { cap: 999, chapter: 6, traits: ['u05'] });
  assert.ok(ev.ready, '調合ができない');
  assert.ok(ev.pool.includes('u05'), 'u05 が調合の候補に出ない: ' + ev.pool.join(','));
  assert.ok(ev.traits.includes('u05'), 'u05 が選べない');
  assert.ok(ev.slots >= 1, '特性の枠がない');
  const made = makeItem('chainmail', placements, { cap: 999, chapter: 6, traits: ['u05'] });
  assert.ok(made.traits.includes('u05'), '作った鎧に u05 が付かない');
});

test('u06 不死鳥の2段階の経路: 検証器が中間素材に融合特性を付けた経路を見つける', () => {
  const built = buildPlacements('gearcharm', 'u06', 6);
  assert.ok(built, '歯車の護符に u06 の経路が見つからない');
  assert.deepEqual(built.steps.map(s => s.trait), ['f19', 'f28'], '第1段階の特性がちがう');
  assert.equal(built.steps.length, 2, '第1段階が2つではない');
  const carriers = built.placements.filter(p => p.item.traits.includes('f19') || p.item.traits.includes('f28'));
  assert.equal(carriers.length, 2, '融合特性を運ぶ品が2つではない');
  assert.ok(carriers.every(p => RECIPES[p.item.id]?.kind === 'material'), '融合特性を運ぶ品が中間素材ではない');
  const checked = checkTrait('gearcharm', 'u06', 6);
  assert.ok(checked?.ok, '歯車の護符に u06 が付けられない');
  assert.ok(checked.evaluate.ready, '調合ができない');
  assert.ok(checked.evaluate.pool.includes('u06'), 'u06 が調合の候補に出ない');
  assert.ok(checked.evaluate.traits.includes('u06'), 'u06 が選べない');
  assert.ok(checked.evaluate.slots >= 1, '特性の枠がない');
});

test('u06 不死鳥の2段階の経路: 響き核[f19]と霜鍛え鋼[f28]を歯車の護符の環に入れる', () => {
  const resonator = craftWithTrait('resonator', 'f19', 6);
  const snowsteel = craftWithTrait('snowsteel', 'f28', 6);
  assert.ok(resonator && snowsteel, '第1段階の中間素材が作れない');
  const placements = [
    { ring: 0, item: { uid: 1, id: snowsteel.item.id, q: snowsteel.item.q, traits: [...snowsteel.item.traits] } },
    { ring: 1, item: { uid: 2, id: resonator.item.id, q: resonator.item.q, traits: [...resonator.item.traits] } },
  ];
  assert.deepEqual(shape(placements), [[0, 'snowsteel', ['f28']], [1, 'resonator', ['f19']]], '歯車の護符の配置がちがう');
  const ev = evaluate('gearcharm', placements, { cap: 999, chapter: 6, traits: ['u06'] });
  assert.ok(ev.ready, '調合ができない');
  assert.ok(ev.pool.includes('u06'), 'u06 が調合の候補に出ない: ' + ev.pool.join(','));
  assert.ok(ev.traits.includes('u06'), 'u06 が選べない');
  assert.ok(ev.slots >= 1, '特性の枠がない');
  const made = makeItem('gearcharm', placements, { cap: 999, chapter: 6, traits: ['u06'] });
  assert.ok(made.traits.includes('u06'), '作った護符に u06 が付かない');
});

test('第6章では u05・u06 は付かない(章の制限)', () => {
  // 響き核[f26]は第6章でも作れるが、u05 は第7章からでないと候補に出ない
  assert.ok(craftWithTrait('resonator', 'f26', 5), '響き核に f26 が第6章で付けられない');
  assert.equal(craftWithTrait('warmoil', 'f18', 5), null, 'ぬくもり油が第6章で作れる');
  for (const [item, u] of [['chainmail', 'u05'], ['gearcharm', 'u06']]) {
    const built = buildPlacements(item, u, 6);
    assert.ok(built, item + ' に ' + u + ' の経路が見つからない');
    const ev = evaluate(item, built.placements, { cap: 999, chapter: 5, traits: [u] });
    assert.ok(!ev.pool.includes(u), '第6章で ' + u + ' が候補に出る');
    assert.ok(!ev.traits.includes(u), '第6章で ' + u + ' が選べる');
  }
});

test('fallback: 基本特性だけの品も、運び手を中間素材で作って経路が見つかる', () => {
  // 鎖編みの胴に f18(d2+t2)を付けるには、t2 を運ぶ採取素材がどの環にも
  // 入らない。旧来の検証器は中間素材に t2 が付くことを想定して経路を
  // 見つけていたが、共有ヘルパーは想定では済ませないので見つからなかった。
  // fallback を入れたため、鉄糸の織物[d2]・鍛え合金[t2]を実際に作って環に
  // 入れる経路が見つかるようになった(バッチ r27 の移行)。
  const checked = checkTrait('chainmail', 'f18', 6);
  assert.ok(checked?.ok, '鎖編みの胴に f18 の経路が見つからない');
  assert.ok(checked.evaluate.pool.includes('f18'), 'f18 が調合の候補に出ない');
  assert.ok(checked.evaluate.traits.includes('f18'), 'f18 が選べない');
  assert.ok(checked.evaluate.slots >= 1, '特性の枠がない');
  const carriers = checked.placements.filter(p => p.item.traits.includes('d2') || p.item.traits.includes('t2'));
  assert.equal(carriers.length, 2, '親を運ぶ品が2つではない');
  assert.ok(carriers.every(p => RECIPES[p.item.id]?.kind === 'material'), '親を運ぶ品が中間素材ではない');
  assert.ok(checked.steps.length >= 2, '第1段階の中間素材がない');
  assert.ok(checked.steps.every(s => s.item.traits.length === 1), '第1段階の中間素材に基本特性が付いていない');
  const made = makeWithTrait('chainmail', 'f18', 6);
  assert.ok(made, '鎖編みの胴に f18 が付けられない');
  assert.ok(made.made.traits.includes('f18'), '作った鎧に f18 が付かない');
});

console.log(`test76_traits: ${n} tests passed`);
