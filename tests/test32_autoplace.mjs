// バッチ32: おまかせ投入(autoPlace)が中間素材を分類の代用品として使いにくくする。
// - 同じ環に入る安い代わり(原料か、下の段の中間素材)があるなら、高い中間素材を代用品として使わない(減点する)
// - 環がその品そのものを指定している場合や、安い代わりがない場合はこれまでどおり使える
// - 代表的な調合の品質・段が極端に下がらない
import assert from 'node:assert/strict';
import { evaluate, autoPlace, isMid } from '../src/alchemy.js';
import { RECIPES, MATERIALS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const it = (uid, id, q, traits = []) => ({ uid, id, q, traits });
const opts = { cap: 999, chapter: 4 };
const at = (a, ring) => a.placements.find(p => p.ring === ring);
const used = (a, id) => a.placements.some(p => p.item.id === id);

test('中間素材かどうかはレシピの産物(中間素材)かどうかで判定する', () => {
  assert.equal(isMid('lens'), true);
  assert.equal(isMid('ingot'), true);
  assert.equal(isMid('goldingot'), true);
  assert.equal(isMid('icicle'), false); // 原料(採取素材)
  assert.equal(isMid('amber'), false);
  assert.equal(isMid('sunmirror'), false); // 道具(中間素材ではない)
  assert.equal(isMid('neutral'), true);
  assert.equal(RECIPES.lens.kind, 'material');
  assert.ok(MATERIALS.icicle);
});

test('原料の輝石があるとき、仲間の gem.qual 環に lens を代用品として使わない', () => {
  const pool = [
    it(1, 'ingot', 300), it(2, 'bluiron', 300), it(3, 'saltpeter', 200),
    it(4, 'lumber', 200), it(5, 'coal', 200),
    it(6, 'lens', 400), it(7, 'glassbloom', 300),
  ];
  const a = autoPlace('c_hammer', pool, opts);
  assert.equal(used(a, 'lens'), false, 'lens が残ること: ' + JSON.stringify(a.placements.map(p => p.ring + ':' + p.item.id)));
  assert.equal(at(a, 5)?.item.id, 'glassbloom', '原料の輝石が gem.qual 環に入ること');
});

test('原料の輝石がないときは、lens を代用品として使える', () => {
  const pool = [
    it(1, 'ingot', 300), it(2, 'bluiron', 300), it(3, 'saltpeter', 200),
    it(4, 'lumber', 200), it(5, 'coal', 200), it(6, 'lens', 400),
  ];
  const a = autoPlace('c_hammer', pool, opts);
  assert.equal(at(a, 5)?.item.id, 'lens', '代わりがないときは lens が入ること');
});

test('環がその品そのものを指定している場合は、中間素材でも使える(陽鏡)', () => {
  const pool = [
    it(1, 'lens', 200), it(2, 'goldingot', 200), it(3, 'glassbloom', 200),
    it(4, 'oil', 200), it(5, 'amber', 200), it(6, 'lens', 200),
  ];
  const a = autoPlace('sunmirror', pool, opts);
  assert.equal(at(a, 0)?.item.id, 'lens', '必須の *lens.dmg 環に lens が入ること');
  assert.equal(at(a, 1)?.item.id, 'goldingot', '必須の *goldingot.dmg 環に goldingot が入ること');
  // 非必須の gem.brokenDmg 環には原料の輝石が入り、lens は指定の環(0)にだけ使う
  assert.equal(at(a, 2)?.item.id, 'glassbloom', '原料の輝石が gem.brokenDmg 環に入ること');
  assert.ok(a.placements.filter(p => p.item.id === 'lens').every(p => p.ring === 0), 'lens は指定の環にだけ使うこと');
});

test('上の段の中間素材は、安い代わりがある分類の代用品には使わない(金の延べ)', () => {
  const pool = [
    it(1, 'ingot', 300), it(2, 'goldingot', 400), it(3, 'bluiron', 300),
    it(4, 'saltpeter', 200), it(5, 'lumber', 200), it(6, 'coal', 200),
    it(7, 'glassbloom', 300),
  ];
  const a = autoPlace('c_hammer', pool, opts);
  assert.equal(at(a, 0)?.item.id, 'ingot', '必須の *ingot.atk 環にも安い ingot が入ること');
  assert.equal(used(a, 'goldingot'), false, 'goldingot が残ること: ' + JSON.stringify(a.placements.map(p => p.ring + ':' + p.item.id)));
});

test('安い代わりがない分類では、中間素材がこれまでどおり使える', () => {
  const pool = [
    it(1, 'ingot', 300), it(2, 'bluiron', 300), it(3, 'saltpeter', 200),
    it(4, 'lumber', 200), it(5, 'coal', 200), it(6, 'lens', 400),
  ];
  const a = autoPlace('c_hammer', pool, opts);
  assert.equal(at(a, 0)?.item.id, 'ingot', '合金の原料はないので *ingot.atk 環に ingot が入ること');
  assert.equal(at(a, 3)?.item.id, 'lumber', '板材の原料はないので lumber.def 環に lumber が入ること');
});

test('代表的な調合の品質・段が極端に下がらない', () => {
  const pool = [
    it(1, 'ingot', 300), it(2, 'bluiron', 300), it(3, 'saltpeter', 200),
    it(4, 'lumber', 200), it(5, 'coal', 200),
    it(6, 'lens', 400), it(7, 'glassbloom', 300),
  ];
  const a = autoPlace('c_hammer', pool, opts);
  const ev = evaluate('c_hammer', a.placements, opts);
  assert.ok(ev.ready, '必須の環が埋まること');
  assert.ok(ev.quality >= 200, '仲間の品質が極端に下がらないこと: ' + ev.quality);
  assert.ok(ev.tiers[0] >= 1 && ev.tiers[1] >= 1, '必須の環の段が立つこと: ' + ev.tiers);
  const sun = autoPlace('sunmirror', [
    it(1, 'lens', 400), it(2, 'goldingot', 400), it(3, 'glassbloom', 300),
    it(4, 'oil', 200), it(5, 'amber', 200),
  ], opts);
  const sev = evaluate('sunmirror', sun.placements, opts);
  assert.ok(sev.ready, '陽鏡の必須の環が埋まること');
  assert.ok(sev.quality >= 250, '陽鏡の品質が極端に下がらないこと: ' + sev.quality);
  assert.ok(sev.tiers[0] >= 1 && sev.tiers[1] >= 1, '陽鏡の必須の環の段が立つこと: ' + sev.tiers);
});

console.log(n + ' tests OK');
