// tests/test51_cycle.mjs — バッチ51: 周回限定レシピを3種追加
// - 巡りの癒やし雫(item・第3章・めぐり貝)、巡りの硝子杖(weapon・第6章・めぐり硝子)、巡りの氷衣(armor・第7章・めぐりの氷水)
// - 既存の3種(巡り砂の焼き石・巡りの花火・巡りの守り環)と種別・章・めぐり素材が重ならない
// - 1周目ではひらめかず、2周目以降で spark の素材を手に入れるとひらめく。環の必須にめぐり素材を要する
// - 図鑑の分母は 785 → 788、作った品は 535 → 538(レシピ3種の追加による仕様変更への追従)。バッチ57で隠し素材2種が増え 790 になり、19回目3つ目でさらに2種増え 792 になった
// node tests/test51_cycle.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { MATERIALS, RECIPES } from '../src/data.js';
import { evaluate, autoPlace } from '../src/alchemy.js';
import { cycleId } from '../src/data/cycle_materials.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };

const NEW = {
  cyc_drops: { name: '巡りの癒やし雫', kind: 'item', tier: 2, spark: 'y2_0' },
  cyc_staff: { name: '巡りの硝子杖', kind: 'weapon', tier: 5, spark: 'y5_0' },
  cyc_coat: { name: '巡りの氷衣', kind: 'armor', tier: 6, spark: 'y6_0' },
};
const OLD = ['cyc_brick', 'cyc_firework', 'cyc_charm'];

test('新3種は周回限定で、種別・章・めぐり素材が既存の3種と重ならない', () => {
  for (const [id, want] of Object.entries(NEW)) {
    const r = RECIPES[id];
    assert.ok(r, id + ' がない');
    assert.equal(r.name, want.name);
    assert.equal(r.kind, want.kind);
    assert.equal(r.tier, want.tier);
    assert.equal(r.cycle, 1, id + ' は周回限定でない');
    assert.equal(r.spark, want.spark);
    // spark の素材は、そのレシピの章の地方のめぐり素材
    assert.equal(MATERIALS[r.spark].source, 'cycle');
    assert.equal(MATERIALS[r.spark].tier, r.tier, id + ' の spark は章に見合うめぐり素材でない');
    assert.equal(r.spark, cycleId(r.tier));
  }
  // 種別: 品の kind と、道具なら対象(回復の品は自分に使う・花火は敵全体)で見る。
  // 巡りの癒やし雫は回復の品で、全体攻撃の巡りの花火とは役割が重ならない
  const roles = [...Object.entries(NEW).map(([id, x]) => [x.kind, RECIPES[id].target || ''].join(':')),
    ...OLD.map(id => [RECIPES[id].kind, RECIPES[id].target || ''].join(':'))];
  assert.equal(new Set(roles).size, roles.length, '種別・役割が重なっている: ' + roles.join(','));
  const tiers = [...Object.values(NEW).map(x => x.tier), ...OLD.map(id => RECIPES[id].tier)];
  assert.equal(new Set(tiers).size, tiers.length, '章が重なっている: ' + tiers.join(','));
  const sparks = [...Object.values(NEW).map(x => x.spark), ...OLD.map(id => RECIPES[id].spark)];
  assert.equal(new Set(sparks).size, sparks.length, 'めぐり素材が重なっている');
  const names = [...Object.values(NEW).map(x => x.name), ...OLD.map(id => RECIPES[id].name)];
  assert.equal(new Set(names).size, names.length, '名前が重なっている');
  assert.deepEqual(Object.keys(RECIPES).filter(id => id.startsWith('cyc_')).sort(),
    [...Object.keys(NEW), ...OLD].sort(), '周回限定レシピは6種');
});

test('1周目ではひらめかず、2周目以降で spark の素材を手に入れるとひらめく', () => {
  for (const [id, want] of Object.entries(NEW)) {
    const s = G.newGame(); s.chapter = 8;
    assert.ok(!G.note(s, [{ id: want.spark }]).includes(id), `1周目で ${id} がひらめく`);
    assert.ok(!s.recipes.includes(id));
    s.ngp = 1;
    assert.ok(G.note(s, [{ id: want.spark }]).includes(id), `2周目で ${id} がひらめかない`);
    assert.ok(s.recipes.includes(id));
    // 章が足りないと2周目でもひらめかない
    const s2 = G.newGame(); s2.ngp = 1; s2.chapter = want.tier - 1;
    assert.ok(!G.note(s2, [{ id: want.spark }]).includes(id), `章が足りないのに ${id} がひらめく`);
    s2.chapter = want.tier;
    assert.ok(G.note(s2, [{ id: want.spark }]).includes(id));
  }
});

test('環の必須にめぐり素材を要する(1周目の環のしきい値は変わらない)', () => {
  for (const [id, want] of Object.entries(NEW)) {
    const r = RECIPES[id];
    const first = r.rings[0];
    assert.equal(first.need, want.spark, id + ' の必須の環がめぐり素材でない');
    assert.ok(first.ess, id + ' のめぐり素材の環が必須でない');
    // 分類の候補にはめぐり素材が入らない(既存の保証: 1周目の環のしきい値が変わらない)
    for (const g of r.rings.slice(1)) assert.notEqual(g.need, want.spark);
  }
});

const stock = (s, ids) => { for (const id of ids) for (let i = 0; i < 2; i++) s.inv.push({ uid: s.uid++, id, q: 100, traits: [] }); };
const craftable = (id, ids) => {
  const s = G.newGame(); s.ngp = 1; s.chapter = 8;
  stock(s, ids);
  assert.ok(G.note(s, [{ id: RECIPES[id].spark }]).includes(id), id + ' がひらめかない');
  const a = autoPlace(id, G.ingredients(s), G.mixOpts(s));
  assert.ok(evaluate(id, a.placements, G.mixOpts(s, a.traits)).ready, id + ' の環がそろわない');
  const r = G.craft(s, id, a.placements, a.traits);
  assert.ok(r.ok, id + ' が作れない: ' + r.why);
  assert.equal(r.item.id, id);
  return r.item;
};

test('新3種はどれも作れる(回復・武器・防具の効果が付く)', () => {
  const drops = craftable('cyc_drops', ['y2_0', 'hillmint', 'dew', 'pearl', 'neutral']);
  assert.ok((drops.stats.heal || 0) > 0, '回復の効果がない');
  const staff = craftable('cyc_staff', ['y5_0', 'glass', 'ingot', 'core1', 'essence1']);
  assert.ok((staff.stats.atk || 0) > 0, '攻撃の効果がない');
  const coat = craftable('cyc_coat', ['y6_0', 'frostcloth', 'icecore', 'cloth', 'essence1']);
  assert.ok((coat.stats.def || 0) > 0, '防御の効果がない');
});

test('図鑑の分母はレシピ3種の分だけ増える(785 → 788、バッチ57で隠し素材2種が増え 790、19回目3つ目でさらに2種増え 792、バッチ62でさらに4種増え 796)。秘境の追加で件数が増えた)', () => {
  assert.equal(Object.keys(RECIPES).length, 551);
  assert.equal(Object.keys(MATERIALS).length, 267);
  assert.equal(G.codexTotal(), 818);
});

console.log(`test51_cycle: ${n} tests passed`);
