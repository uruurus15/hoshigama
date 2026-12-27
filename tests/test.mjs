import { levelsFrom, traitEff, MAX_LV } from '../src/data.js';
import { toolStats } from '../src/alchemy.js';
import { itemElems, pointsOf, grantsFrom } from '../src/alchemy.js';
import { fuse, TRAITS, TRAIT_POOLS, SIDE_TRAITS } from '../src/data.js';
import { ELITE_IDS } from '../src/data/enemies.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluate, makeItem, autoPlace, whyNot } from '../src/alchemy.js';
import * as G from '../src/game.js';
import { RECIPES, SKILLS, MATERIALS, ENEMIES, CAPS, START_RECIPES } from '../src/data.js';
import { AREAS, CHAPTERS } from '../src/world.js';
import { startBattle, act, canAct } from '../src/battle.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const it = (uid, id, q, traits = []) => ({ uid, id, q, traits });

test('品質は投入した品の品質の平均', () => {
  const pl = [{ ring: 0, item: it(1, 'dew', 40) }, { ring: 1, item: it(2, 'sunleaf', 61) }];
  const ev = evaluate('neutral', pl, { cap: 999 });
  assert.equal(ev.avg, 51); // (40+61)/2 = 50.5
  assert.equal(ev.quality, ev.avg + ev.ringQual);
});
test('加算は環と特性。上限で切る', () => {
  const pl = [{ ring: 0, item: it(1, 'dew', 90, ['q2']) }, { ring: 1, item: it(2, 'sunleaf', 90) }];
  const free = evaluate('neutral', pl, { cap: 999, traits: ['q2'] });
  assert.equal(free.traitQual, 20);
  assert.equal(free.quality, 90 + free.ringQual + 20);
  const capped = evaluate('neutral', pl, { cap: 100, traits: ['q2'] });
  assert.equal(capped.quality, 100);
  assert.equal(capped.cut, free.quality - 100);
});
test('持っていない特性は引き継げない', () => {
  const ev = evaluate('neutral', [{ ring: 0, item: it(1, 'dew', 50) }], { traits: ['q3'] });
  assert.deepEqual(ev.traits, []);
});
test('環はつながるまで入れられない', () => {
  assert.ok(whyNot('neutral', [], 2, it(1, 'dew', 10)));
  assert.equal(whyNot('neutral', [{ ring: 0, item: it(1, 'dew', 10) }], 2, it(2, 'dew', 10)), null);
});
test('必須の環が空だと完成しない', () => {
  assert.equal(evaluate('neutral', [{ ring: 0, item: it(1, 'dew', 10) }]).ready, false);
});
test('データの整合', () => {
  for (const [id, r] of Object.entries(RECIPES)) {
    assert.equal(r.out, id);
    r.rings.forEach((g, i) => {
      assert.equal(g.th.length, g.v.length, id + ':' + i);
      if (g.link) assert.ok(g.link[0] < i, id + ':' + i + ' の親は前に置く');
      if (g.k === 'idea') assert.ok(RECIPES[g.v[0]]);
    });
    assert.ok(r.rings.some(g => g.ess), id);
  }
  for (const a of Object.values(AREAS)) {
    const w = a.map[0].length;
    for (const row of a.map) assert.equal(row.length, w, a.name + ' ' + row);
    for (const t of Object.values(a.nodes)) for (const l of Object.values(t)) for (const m of l) assert.ok(MATERIALS[m], m);
  }
  for (const e of Object.values(ENEMIES)) for (const d of e.drops) assert.ok(MATERIALS[d], d);
  for (const c of CHAPTERS) assert.ok(RECIPES[c.key] && ENEMIES[c.boss]);
  for (const k of SKILLS) if (k.eff.recipe) assert.ok(RECIPES[k.eff.recipe]);
});
test('調合すると素材が減り、覚えていないレシピは作れない', () => {
  const s = G.newGame();
  assert.equal(G.craft(s, 'bomb', [], []).ok, false);
  const before = s.inv.length;
  const a = autoPlace('neutral', G.ingredients(s), G.mixOpts(s));
  const r = G.craft(s, 'neutral', a.placements, a.traits);
  assert.ok(r.ok, r.why);
  assert.equal(s.inv.length, before - a.placements.length + r.count);
});
test('主を倒すと上限の心得が現れ、SPで取ると上限が上がる', () => {
  const s = G.newGame(); s.sp = 0;
  assert.equal(G.capOf(s), 100);
  assert.equal(G.learn(s, 'cap1'), false);
  G.victory(s, ['toad'], () => 0.5);
  assert.equal(s.chapter, 0);
  G.victory(s, [CHAPTERS[0].boss], () => 0.5);
  assert.equal(G.capOf(s), 100, '倒しただけでは上がらない');
  s.sp = 999; assert.equal(G.learn(s, 'cap2'), false, '順番に取る');
  assert.ok(G.learn(s, 'cap1')); assert.equal(G.capOf(s), 200);
  for (const [i, c] of CHAPTERS.entries()) { if (i) { const r = G.victory(s, [c.boss], () => 0.5); assert.ok(r.advanced); } s.sp = 9999; G.learn(s, 'cap' + s.chapter); assert.equal(G.capOf(s), CAPS[s.chapter]); }
  assert.ok(s.won);
});
test('各章の品の必要品質は、その章で取れる上限の内', () => {
  CHAPTERS.forEach((c, i) => assert.ok(RECIPES[c.key].need <= CAPS[i], c.key));
});
test('中間素材は一度に複数、装備は1個', () => {
  const s = G.newGame();
  const a = autoPlace('neutral', G.ingredients(s), G.mixOpts(s));
  const r = G.craft(s, 'neutral', a.placements, a.traits);
  assert.ok(r.count >= 3); assert.equal(s.inv.filter(i => i.id === 'neutral').length, r.count);
  assert.equal(G.makeCount(s, 'staff1', { effects: { make: 2 } }), 1);
});
test('全素材が地図か敵から手に入り、どれかの環に入る', () => {
  const got = new Set();
  for (const a of Object.values(AREAS)) for (const t of Object.values(a.nodes)) for (const l of Object.values(t)) l.forEach(m => got.add(m));
  for (const e of Object.values(ENEMIES)) [...e.drops, e.rare].forEach(m => got.add(m));
  const rings = Object.values(RECIPES).flatMap(r => r.rings);
  for (const [id, m] of Object.entries(MATERIALS)) {
    assert.ok(got.has(id), '手に入らない: ' + id);
    assert.ok(rings.some(g => g.need === id || m.cats.includes(g.need)), '使い道がない: ' + id);
  }
});
test('全レシピが心得かひらめきか物語で覚えられる', () => {
  const ok = new Set([...START_RECIPES, ...CHAPTERS.map(c => c.key), ...SKILLS.filter(k => k.eff.recipe).map(k => k.eff.recipe), ...Object.keys(RECIPES).filter(k => RECIPES[k].unlock || RECIPES[k].kind === 'explore'), ...Object.values(RECIPES).flatMap(r => r.rings.filter(g => g.k === 'idea').map(g => g.v[0])), ...Object.keys(RECIPES).filter(k => RECIPES[k].spark)]);
  for (const id of Object.keys(RECIPES)) { assert.ok(ok.has(id), id); assert.ok(!MATERIALS[id], '名前が重なる: ' + id); }
});
test('全部の環に、入れられて属性を持つ品がある', () => {
  for (const [id, r] of Object.entries(RECIPES)) r.rings.forEach((g, i) => {
    const c = [...Object.entries(MATERIALS), ...Object.entries(RECIPES).filter(([k, x]) => x.kind === 'material' || k === g.need)].filter(([k, x]) => (g.need === k || x.cats.includes(g.need)) && x.tier <= r.tier && x.e[g.elem]);
    assert.ok(c.length, id + ':' + i);
  });
});
test('道具の効果はどれも戦いを変える', () => {
  const effects = new Set(Object.values(RECIPES).filter(r => r.kind === 'item').flatMap(r => r.rings.map(g => g.k)).filter(k => !['qual', 'uses', 'slot', 'make', 'idea'].includes(k)));
  for (const k of effects) {
    const run = v => {
      const s = G.newGame(); s.hp = 30;
      s.inv.push({ uid: 900, id: k === 'haste' || k === 'ccGain' ? 'gale' : ['heal', 'healPct', 'regen', 'cure', 'guardS', 'barrier', 'atkUp', 'defUp', 'critUp', 'revive', 'echo', 'counter'].includes(k) ? 'salve' : 'stoneshot', q: 100, traits: [], stats: { ...(['dmg', 'heal'].includes(k) ? {} : ['multi', 'pierce', 'crit', 'execute', 'bossDmg', 'brokenDmg', 'weakDmg', 'drain'].includes(k) ? { dmg: 60 } : {}), ...v } });
      s.pouch[0] = 900; s.inv.push({ uid: 901, id: 'stoneshot', q: 100, traits: [], stats: { dmg: 80 } }); s.pouch[1] = 901;
      const b = startBattle(s, [k === 'bossDmg' ? CHAPTERS[0].boss : 'treant']);
      b.cc = 10; const e = b.enemies[0];
      e.def = 20; e.atk = 90; e.inflict = 'burn'; e.hp = e.maxhp = 900;
      if (k === 'execute') e.hp = 200; if (k === 'brokenDmg') e.broken = true; if (k === 'weakDmg') e.weak = 'bolt';
      if (k === 'cure') b.hero.st.poison = 3;
      let i = 0; const rnd = () => [0.05, 0.5, 0.3][i++ % 3];
      const log = [...act(b, { type: 'item', slot: 0 }, rnd)];
      if (k === 'echo') { b.cc = 10; log.push(...act(b, { type: 'item', slot: 1 }, rnd)); }
      for (let t = 0; t < 3 && !b.over; t++) log.push(...act(b, { type: 'attack' }, rnd));
      return JSON.stringify([log, b.hero.hp, b.cc, b.hero.t, b.enemies.map(x => [x.hp, x.t, x.br])]);
    };
    const v = { execute: 80, multi: 2, pierce: 70 }[k] ?? 60;
    assert.notEqual(run({ [k]: v }), run({}), '何も変えない効果: ' + k);
  }
});
test('古い記録(v1)を読むと、取っていた上限と装備が残る', () => {
  const old = { v: 1, chapter: 2, won: false, sp: 50, gem: 0, uid: 5, inv: [{ uid: 1, id: 'staff1', q: 90, traits: ['p1'], stats: { atk: 12 } }], recipes: ['neutral', 'plank', 'staff1'], skills: ['uses1'], lv: 9, exp: 0,
    equip: { weapon: 1, armor: null, charm: null }, tools: { sickle: null, axe: null, net: null }, pouch: [null, null, null, null], hp: 50, area: 'mine', pos: [3, 3], seen: {}, made: {}, opened: {}, cleared: { bear: true, toad: true } };
  const s = G.load(JSON.stringify(old));
  assert.equal(G.capOf(s), 600);
  assert.equal(s.chapter, 3); assert.equal(s.area, 'atelier'); assert.equal(s.equip.weapon, 1);
  assert.ok(s.recipes.includes('boots') && s.recipes.includes('raft'));
});
test('リビルドで足すと消費は足した分だけ', () => {
  const s = G.newGame(); s.skills.push('rebuild'); s.recipes.push('salve');
  const ing = id => G.ingredients(s).find(i => i.id === id);
  const r = G.craft(s, 'salve', [{ ring: 0, item: ing('sunleaf') }, { ring: 1, item: ing('dew') }], []);
  assert.ok(r.ok, r.why);
  const before = s.inv.length;
  const r2 = G.craft(s, 'salve', [...r.item.mix.placements, { ring: 0, item: ing('sunleaf') }], [], r.item.uid);
  assert.ok(r2.ok, r2.why);
  assert.equal(r2.item.uid, r.item.uid);
  assert.equal(s.inv.length, before - 1);
  assert.ok(r2.item.q >= r.item.q);
});
test('複製はジェムを払う。還して得るより高い', () => {
  const s = G.newGame(); s.dupPot = true; s.recipes.push('bomb');
  const a = autoPlace('bomb', G.ingredients(s), G.mixOpts(s));
  const r = G.craft(s, 'bomb', a.placements, a.traits);
  assert.ok(r.ok, r.why);
  assert.ok(G.dupCost(r.item) > G.gemValue(r.item));
  assert.equal(G.duplicate(s, r.item.uid), false);
  s.gem = 999;
  assert.ok(G.duplicate(s, r.item.uid));
});
test('セーブの往復', () => {
  const s = G.newGame(); s.chapter = 2; s.skills.push('cap1', 'cap2');
  assert.equal(G.capOf(G.load(JSON.stringify(s))), 300);
  assert.equal(G.load('こわれた'), null);
});
test('戦闘は終わる。CCが足りない道具は使えない', () => {
  const s = G.newGame();
  const b = startBattle(s, ['puyo']);
  assert.equal(canAct(b, { type: 'item', slot: 0 }), false);
  for (let i = 0; i < 50 && !b.over; i++) act(b, { type: 'attack' }, () => 0.5);
  assert.equal(b.over, 'win');
});
test('指定素材を手に入れると、そのレシピを思いつく', () => {
  const s = G.newGame();
  const [id, r] = Object.entries(RECIPES).find(([, x]) => x.spark && x.tier === 0 && MATERIALS[x.spark]?.source === 'rare');
  assert.ok(!s.recipes.includes(id));
  assert.ok(G.note(s, [{ id: r.spark }]).includes(id));
});
test('宝箱は一度だけ開く', () => {
  const s = G.newGame();
  assert.equal(G.openChest(s, 'r0m0:1,1', 'r0m0', () => 0.5).length, 3);
  assert.equal(G.openChest(s, 'r0m0:1,1', 'r0m0', () => 0.5), null);
});
test('数がそろっている', () => {
  assert.ok(Object.keys(RECIPES).length >= 500);
  assert.ok(Object.keys(MATERIALS).length >= 230);
});
test('品質が高いほど属性値が増える', () => {
  const low = { id: 'plank', q: 10 }, high = { id: 'plank', q: 900 };
  const elem = Object.keys(itemElems(low))[0];
  assert.equal(pointsOf({ elem }, high) - pointsOf({ elem }, low), 4);
});
test('中間素材の素材効果は、装備に引き継がれる', () => {
  const id = Object.keys(RECIPES).find(k => RECIPES[k].kind === 'material' && RECIPES[k].grant);
  const g = grantsFrom([{ item: { id, q: 200 } }]);
  assert.ok(Object.values(g)[0] > 0);
});
test('二つの特性がそろうと合成特性が選べる', () => {
  assert.ok(fuse(['p1', 'd1'], 8).includes('f01'));
  assert.ok(fuse(['p1', 'd1', 'h1'], 8).includes('u01'));
  assert.ok(!fuse(['p1'], 8).includes('f01'));
});
test('仲間は二人まで。部品で強くなる', () => {
  const s = G.newGame();
  const add = (id, q) => { const it = { uid: s.uid++, id, q, traits: [], stats: id[0] === 'p' ? { atk: 20 } : {} }; s.inv.push(it); return it; };
  const a = add('c_guard', 100), b = add('c_nurse', 100), c = add('c_wind', 100), arm = add('p_arm1', 100);
  assert.ok(G.equip(s, a.uid) && G.equip(s, b.uid));
  assert.equal(G.equip(s, c.uid), false);
  const before = G.allyStats(s, a.uid).atk;
  assert.ok(G.setPart(s, a.uid, arm.uid));
  assert.ok(G.allyStats(s, a.uid).atk > before && G.isUsed(s, arm.uid) && G.isUsed(s, a.uid));
  const battle = startBattle(s, ['puyo', 'puyo']);
  assert.equal(battle.allies.length, 2);
  for (let i = 0; i < 40 && !battle.over; i++) act(battle, { type: 'guard' }, () => 0.5);
  assert.equal(battle.over, 'win', '仲間だけでも敵は減る');
});
test('道具がないと障害物は開かず、作り方を思いつく', () => {
  const s = G.newGame();
  assert.deepEqual(G.tryObstacle(s, 'r0m1', 'bomb_key'), { opened: false, idea: true });
  s.inv.push({ uid: s.uid++, id: 'bomb_key', q: 30, traits: [] });
  assert.equal(G.tryObstacle(s, 'r0m1', 'bomb_key').opened, true);
  assert.ok(G.openGates(s)['o:r0m1']);
});
test('古い記録を読むと、心得の複製は SP で戻る', () => {
  const s = G.newGame(); s.v = 2; s.chapter = 4; s.skills.push('dup'); for (const k of ['party', 'parts', 'opened', 'fav', 'traitSeen']) delete s[k];
  const o = G.load(JSON.stringify(s));
  assert.equal(o.sp, s.sp + 60); assert.ok(o.recipes.includes('c_guard') && o.recipes.includes('c_hammer')); assert.equal(o.party.length, 2);
});
test('使っている絵の名前は全部ある', () => {
  const art = readFileSync(new URL('../src/art.js', import.meta.url), 'utf8');
  const body = art.slice(art.indexOf('const ICONS = {'), art.indexOf('const iconCache'));
  const have = new Set([...body.matchAll(/^  (\w+)\(a/gm)].map(m => m[1]));
  const bad = [...new Set([...Object.values(RECIPES), ...Object.values(MATERIALS)].map(x => x.icon).filter(i => !have.has(i)))];
  assert.deepEqual(bad, []);
});
test('寄り道の主を倒しても落ちない。専用の素材と特性が出る', () => {
  for (const id of ELITE_IDS) {
    const s = G.newGame(); let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 200; i++) G.victory(s, [id], rnd);
    assert.ok(s.inv.some(x => x.traits.some(t => t.startsWith('x_'))), id);
  }
});
test('合成は上の段階の特性でも成り立つ。どの特性もどこかで付く', () => {
  assert.ok(fuse(['p3', 'd3'], 8).includes('f01'));
  const got = new Set([...TRAIT_POOLS.flat(), ...SIDE_TRAITS.flat()]);
  for (const t of fuse([...got], 8)) got.add(t);
  assert.deepEqual(Object.keys(TRAITS).filter(t => !got.has(t)), []);
});
test('仲間の部品の効き目は仲間に届き、道具の素材効果は持っていれば働く', () => {
  const s = G.newGame();
  const a = { uid: s.uid++, id: 'c_guard', q: 100, traits: [], stats: {} }; s.inv.push(a);
  const before = G.allyStats(s, a.uid);
  a.traits = ['f22'];
  const after = G.allyStats(s, a.uid);
  assert.ok(after.atk > before.atk && after.maxhp > before.maxhp);
  const tool = { uid: s.uid++, id: 'sickle', q: 100, traits: [], stats: {}, grants: { gq: 10 } }; s.inv.push(tool); s.tools.sickle = tool.uid;
  assert.equal(G.heroStats(s).p.gq, 10);
});
test('古い記録で行った寄り道は、開いたままになる', () => {
  const s = G.newGame(); s.v = 2; delete s.opened; s.visited.s0m0 = true;
  assert.ok(G.load(JSON.stringify(s)).opened.r0m1);
});
test('合成は章が進むまで解けない。上位は第6章まで出ない', () => {
  assert.deepEqual(fuse(['p1', 'd1', 'h1']), ['p1', 'd1', 'h1']);
  assert.ok(!fuse(['p1', 'd1'], 1).includes('f01'));
  const all = Object.keys(TRAITS).filter(t => TRAITS[t].rank <= 3);
  let prev = 0;
  for (let ch = 0; ch <= 8; ch++) {
    const f = fuse(all, ch).filter(t => TRAITS[t].rank >= 4);
    assert.ok(f.length >= prev); prev = f.length;
    if (ch < 6) assert.ok(!f.some(t => TRAITS[t].rank >= 5), 'ch' + ch);
  }
});
test('作り直しても、品がもともと持つ特性とレベルは消えない', () => {
  const pl = [{ ring: 0, item: { uid: 1, id: 'dew', q: 50, traits: ['p1'] } }];
  const made = makeItem('neutral', pl, { cap: 999, traits: ['u01'], chapter: 0, keep: ['u01'] });
  assert.deepEqual(made.traits, ['u01']);
  assert.equal(makeItem('neutral', pl, { cap: 999, traits: ['p1'], keep: ['p1'], keepTl: { p1: 4 } }).tl.p1, 4);
});
test('特性レベルは、装備・仲間と部品・戦闘の道具に効く', () => {
  const s = G.newGame();
  const eq = { uid: s.uid++, id: 'ring', q: 100, traits: ['p3'], stats: {} }; s.inv.push(eq); s.equip.charm = eq.uid;
  const a1 = G.heroStats(s).atk; eq.tl = { p3: 5 }; assert.ok(G.heroStats(s).atk > a1);
  const ally = { uid: s.uid++, id: 'c_hammer', q: 100, traits: ['h3'], stats: {} }; s.inv.push(ally);
  const h1 = G.allyStats(s, ally.uid).maxhp; ally.tl = { h3: 5 }; assert.ok(G.allyStats(s, ally.uid).maxhp > h1);
  const dmg = tl => {
    const t = G.newGame(); const bomb = { uid: t.uid++, id: 'bomb', q: 100, traits: ['b1'], tl, stats: { dmg: 100 } };
    t.inv.push(bomb); t.pouch[0] = bomb.uid;
    const rnd = () => 0.5, b = startBattle(t, ['puyo'], rnd); b.cc = 10;
    b.enemies[0].hp = b.enemies[0].maxhp = 99999;
    act(b, { type: 'item', slot: 0, target: b.enemies[0].key }, rnd);
    return 99999 - b.enemies[0].hp;
  };
  assert.ok(dmg({ b1: 5 }) > dmg(undefined));
});
test('同じ系統の下と上で別の特性になり、二つを重ねると最上位になる', () => {
  assert.ok(fuse(['p1', 'p2'], 4).includes('m_p_1'));
  assert.ok(!fuse(['p2'], 8).includes('m_p_1'));
  assert.ok(!fuse(['p3'], 8).includes('m_p_2'));
  assert.ok(fuse(['p1', 'p2', 'p3'], 8).includes('m_p_3'));
});
test('同じ特性を重ねるとレベルが上がる。上限があり、段の上下は逆転しない', () => {
  const two = [{ traits: ['p1'] }, { traits: ['p1'], tl: { p1: 2 } }];
  assert.equal(levelsFrom(two).p1, 3);
  assert.equal(levelsFrom(Array(9).fill(two[0])).p1, MAX_LV);
  assert.ok(traitEff('p1', 3).atkP > traitEff('p1').atkP);
  for (const k of ['p', 'd', 'h', 'q']) { const key = Object.keys(TRAITS[k + 1].eff)[0]; assert.ok(traitEff(k + 1, MAX_LV)[key] < traitEff(k + 2, MAX_LV)[key]); }
  assert.equal(traitEff('st1', 5).ccStart, TRAITS.st1.eff.ccStart);
});
test('レベルは出来上がりの品・複製・作り直し・保存を通して残る', () => {
  const pl = [0, 1].map(i => ({ ring: 0, item: { uid: i + 1, id: 'dew', q: 50, traits: ['q1'] } }));
  const made = makeItem('neutral', pl, { cap: 999, traits: ['q1'], chapter: 0 });
  assert.equal(made.tl.q1, 2);
  assert.equal(made.mix.placements.length, 2);
  const again = makeItem('neutral', made.mix.placements, { cap: 999, traits: ['q1'] });
  assert.equal(again.tl.q1, 2);
  const s = G.newGame(); s.inv.push({ uid: s.uid++, ...made }); s.dupPot = true; s.gem = 999;
  assert.ok(G.duplicate(s, s.inv.at(-1).uid));
  assert.equal(G.load(JSON.stringify(s)).inv.at(-1).tl.q1, 2);
});
test('素材ごとの特性の候補は、その地方の表を全部使う', () => {
  for (let tier = 0; tier < TRAIT_POOLS.length; tier++) {
    const got = new Set(Object.keys(MATERIALS).filter(k => MATERIALS[k].tier === tier).flatMap(k => G.traitCands(k)));
    assert.deepEqual(TRAIT_POOLS[tier].filter(t => !got.has(t)), [], 'tier ' + tier);
  }
});
test('採取道具は品質が高いほど、集まる品が良くなる', () => {
  for (const id of Object.keys(RECIPES).filter(k => RECIPES[k].kind === 'tool')) {
    const stats = { gq: 20, rare: 30, trait: 30, gn: 1 };
    const [a, b, c] = [50, 300, 999].map(q => toolStats({ id, q, stats }));
    for (const k of ['gq', 'rare', 'trait']) assert.ok(a[k] < b[k] && b[k] < c[k], id + k);
    assert.ok(c.gn > a.gn && c.rare <= 100);
  }
});
test('素早さが上限の目安を超えても、特性のレベルは効く', () => {
  const s = G.newGame();
  const eq = { uid: s.uid++, id: 'ring', q: 100, traits: ['s3'], tl: { s3: 1 }, stats: { spd: 60 } }; s.inv.push(eq); s.equip.charm = eq.uid;
  const a = G.heroStats(s).spd; assert.ok(a > G.SPD_SOFT);
  eq.tl = { s3: 5 }; assert.ok(G.heroStats(s).spd > a);
});
console.log(n + ' tests OK');
