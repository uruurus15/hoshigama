import { levelsFrom, traitEff, MAX_LV } from '../src/data.js';
import { toolStats } from '../src/alchemy.js';
import { itemElems, pointsOf, grantsFrom } from '../src/alchemy.js';
import { fuse, TRAITS, TRAIT_POOLS, SIDE_TRAITS, CYCLE_TRAITS, SECRET_TRAITS } from '../src/data.js';
import { ELITE_IDS } from '../src/data/enemies.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluate, makeItem, autoPlace, whyNot } from '../src/alchemy.js';
import * as G from '../src/game.js';
import { RECIPES, SKILLS, MATERIALS, ENEMIES, CAPS, START_RECIPES } from '../src/data.js';
import { AREAS, CHAPTERS } from '../src/world.js';
import { startBattle, act, canAct } from '../src/battle.js';
import { sources } from '../src/codex.js';
import { bossReady } from './playthrough.mjs';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const it = (uid, id, q, traits = []) => ({ uid, id, q, traits });

test('品質が上限を30以上あふれると大成功になる', () => {
  const hi = [{ ring: 0, item: it(1, 'dew', 999) }, { ring: 1, item: it(2, 'sunleaf', 999) }];
  assert.equal(evaluate('neutral', hi, { cap: 100 }).great, true);
  const mid = [{ ring: 0, item: it(1, 'dew', 500) }, { ring: 1, item: it(2, 'sunleaf', 500) }];
  assert.equal(evaluate('neutral', mid, { cap: 999 }).great, false);
  const lo = [{ ring: 0, item: it(1, 'dew', 10) }];
  assert.equal(evaluate('neutral', lo, { cap: 999 }).great, false);
  assert.equal(evaluate('neutral', [], { cap: 100 }).great, false);
});
test('大成功の調合は中間素材がもう1個、ほかの品はSPが1.5倍', () => {
  const s = G.newGame();
  for (const id of ['dew', 'sunleaf', 'redberry']) s.inv.push({ uid: s.uid++, id, q: 999, traits: [] });
  const a = autoPlace('neutral', G.ingredients(s), G.mixOpts(s));
  const ev = evaluate('neutral', a.placements, G.mixOpts(s, a.traits));
  assert.ok(ev.great);
  const r = G.craft(s, 'neutral', a.placements, a.traits);
  assert.ok(r.ok && r.great, r.why);
  assert.equal(r.count, G.makeCount(s, 'neutral', ev) + 1);
  s.recipes.push('salve');
  for (const id of ['dew', 'sunleaf', 'redberry']) s.inv.push({ uid: s.uid++, id, q: 999, traits: [] });
  const b = autoPlace('salve', G.ingredients(s), G.mixOpts(s));
  assert.ok(evaluate('salve', b.placements, G.mixOpts(s, b.traits)).great);
  const q = evaluate('salve', b.placements, G.mixOpts(s, b.traits)).quality, exp = Math.round(G.spFor(s, 'salve', q) * 1.5);
  const r2 = G.craft(s, 'salve', b.placements, b.traits);
  assert.ok(r2.ok && r2.great, r2.why);
  assert.equal(r2.sp, exp);
});
test('品質は投入した品の品質の平均 + 最高の品の上乗せ', () => {
  const pl = [{ ring: 0, item: it(1, 'dew', 40) }, { ring: 1, item: it(2, 'sunleaf', 61) }];
  const ev = evaluate('neutral', pl, { cap: 999 });
  assert.equal(ev.avg, 51); // (40+61)/2 = 50.5
  // 仕様変更(バッチ59): 最高の品(61)をもう半個分数えるので上乗せは (61-51)/3/2=1.67→2。
  assert.equal(ev.best, 61);
  assert.equal(ev.bestBonus, 2);
  assert.equal(ev.quality, ev.avg + ev.bestBonus + ev.ringQual);
});
test('加算は環と特性。上限で切る', () => {
  const pl = [{ ring: 0, item: it(1, 'dew', 90, ['q2']) }, { ring: 1, item: it(2, 'sunleaf', 90) }];
  const free = evaluate('neutral', pl, { cap: 999, traits: ['q2'] });
  assert.equal(free.traitQual, 20);
  assert.equal(free.quality, 90 + free.ringQual + 20);
  // 素材の平均90の1.2倍 = 108 までは、心得の上限100を超えられる
  const capped = evaluate('neutral', pl, { cap: 100, traits: ['q2'] });
  assert.equal(capped.cap, 108);
  assert.equal(capped.quality, 108);
  assert.equal(capped.cut, free.quality - 108);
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
  G.victory(s, ['puyo'], () => 0.5);
  assert.equal(s.chapter, 0);
  G.victory(s, [CHAPTERS[0].boss], () => 0.5);
  assert.equal(G.capOf(s), 100, '倒しただけでは上がらない');
  s.sp = 999; assert.equal(G.learn(s, 'cap2'), false, '順番に取る');
  assert.ok(G.learn(s, 'cap1')); assert.equal(G.capOf(s), 200);
  for (const [i, c] of CHAPTERS.entries()) { if (i) { const r = G.victory(s, [c.boss], () => 0.5); assert.ok(r.advanced); } s.sp = 9999; G.learn(s, 'cap' + s.chapter); assert.equal(G.capOf(s), CAPS[s.chapter]); }
  assert.ok(s.won);
});
test('主は倒したあと再戦でき、勝つたびに強くなる', () => {
  const s = G.newGame();
  const boss = CHAPTERS[0].boss;
  const r1 = G.victory(s, [boss], () => 0.5);
  assert.ok(r1.advanced);
  assert.equal(s.chapter, 1);
  assert.equal(s.rematch[boss] || 0, 0);
  const before = startBattle(s, [boss]).enemies[0];
  const r2 = G.victory(s, [boss], () => 0.5);
  assert.equal(r2.advanced, null, '再戦で章は進まない');
  assert.equal(s.rematch[boss], 1);
  const after = startBattle(s, [boss]).enemies[0];
  assert.ok(after.hp > before.hp && after.atk > before.atk && after.def > before.def);
  assert.equal(after.hp, Math.round(before.hp * 1.5));
  const s2 = G.newGame(); delete s2.rematch;
  assert.deepEqual(G.load(JSON.stringify(s2)).rematch, {});
});
test('仲間との絆: 勝利で参加した仲間だけ絆が増え、レベルが上がる', () => {
  const s = G.newGame();
  const a = { uid: s.uid++, id: 'c_hammer', q: 100, traits: [] };
  const b = { uid: s.uid++, id: 'c_nurse', q: 100, traits: [] };
  s.inv.push(a, b);
  s.party = [a.uid, null];
  assert.equal(G.bondLevel(s, 'c_hammer'), 0);
  assert.equal(G.bondToNext(s, 'c_hammer'), 3);
  const r1 = G.victory(s, ['toad'], () => 0.5);
  assert.equal(s.bond.c_hammer, 1);
  assert.equal(s.bond.c_nurse || 0, 0, 'パーティ外の仲間は増えない');
  assert.deepEqual(r1.bondUps, [], '1戦ではまだレベルが上がらない');
  const r2 = G.victory(s, ['toad'], () => 0.5);
  const r3 = G.victory(s, ['toad'], () => 0.5);
  assert.equal(G.bondLevel(s, 'c_hammer'), 1);
  assert.equal(G.bondToNext(s, 'c_hammer'), 5);
  assert.equal(r3.bondUps.length, 1);
  assert.equal(r3.bondUps[0].id, 'c_hammer');
  assert.equal(r3.bondUps[0].level, 1);
});
test('仲間との絆: レベルとしきい値(0/3/8/15/25/40戦)', () => {
  const s = G.newGame();
  const cases = [[0, 0, 3], [2, 0, 1], [3, 1, 5], [7, 1, 1], [8, 2, 7], [14, 2, 1], [15, 3, 10], [24, 3, 1], [25, 4, 15], [39, 4, 1], [40, 5, null], [99, 5, null]];
  for (const [pts, lv, next] of cases) {
    s.bond = { c_hammer: pts };
    assert.equal(G.bondLevel(s, 'c_hammer'), lv, `${pts}戦でレベル${lv}`);
    assert.equal(G.bondToNext(s, 'c_hammer'), next, `${pts}戦で次まで${next}戦`);
  }
  assert.equal(G.bondStars(s, 'c_hammer'), '♥♥♥♥♥');
  s.bond = { c_hammer: 3 };
  assert.equal(G.bondStars(s, 'c_hammer'), '♥♡♡♡♡');
});
test('仲間との絆: レベルが上がると体力・攻撃・防御が上がり、素早さは変わらない', () => {
  const s = G.newGame();
  s.lv = 30; // 数値が大きい状態で測る(低レベルだと丸めで差が出ない)
  const a = { uid: s.uid++, id: 'c_hammer', q: 300, traits: [] };
  s.inv.push(a);
  const base = G.allyStats(s, a.uid);
  s.bond = { c_hammer: 40 }; // レベル5(+10%)
  const up = G.allyStats(s, a.uid);
  // 丸めがあるので比率で見る(±2%の許容範囲)
  for (const k of ['maxhp', 'atk', 'def']) assert.ok(Math.abs(up[k] / base[k] - 1.1) < 0.02, `${k} が約+10%: ${base[k]} -> ${up[k]}`);
  assert.ok(up.maxhp > base.maxhp && up.def > base.def);
  assert.equal(up.spd, base.spd, '素早さは絆で変わらない');
  s.bond = { c_hammer: 3 }; // レベル1(+2%)
  const lv1 = G.allyStats(s, a.uid);
  assert.ok(lv1.maxhp > base.maxhp && lv1.maxhp < up.maxhp);
});
test('仲間との絆: 種類に紐づくので作り直しても残り、旧セーブでも動き、NG+では引き継がない', () => {
  const s = G.newGame();
  const a = { uid: s.uid++, id: 'c_hammer', q: 100, traits: [] };
  s.inv.push(a);
  s.party = [a.uid, null];
  for (let i = 0; i < 3; i++) G.victory(s, ['toad'], () => 0.5);
  assert.equal(G.bondLevel(s, 'c_hammer'), 1);
  // 仲間を作り直す(別の品・別のuid、同じ種類)。絆は消えない
  const fresh = { uid: s.uid++, id: 'c_hammer', q: 120, traits: [] };
  s.inv = s.inv.filter(i => i.uid !== a.uid);
  s.inv.push(fresh);
  assert.equal(G.bondLevel(s, 'c_hammer'), 1);
  assert.ok(G.allyStats(s, fresh.uid).maxhp > G.allyStats({ ...s, bond: {} }, fresh.uid).maxhp, '作り直した仲間にも絆ボーナスが付く');
  // 旧セーブ相当(bond がない)でも victory・allyStats・load が動く
  const old = G.newGame();
  old.inv.push({ uid: old.uid++, id: 'c_hammer', q: 100, traits: [] });
  old.party = [old.inv.at(-1).uid, null];
  delete old.bond;
  assert.equal(G.allyStats(old, old.party[0]).maxhp > 0, true);
  G.victory(old, ['toad'], () => 0.5);
  assert.equal(old.bond.c_hammer, 1);
  const s2 = G.newGame(); delete s2.bond;
  assert.deepEqual(G.load(JSON.stringify(s2)).bond, {});
  // NG+ では絆は引き継がない
  s.bond = { c_hammer: 40 };
  const next = G.startCycle(s);
  assert.deepEqual(next.bond, {});
  assert.equal(next.ngp, 1);
});
test('仲間との絆: レベル5の特典は役割ごとに付く(レベル4では付かない)', () => {
  const s = G.newGame();
  s.lv = 30;
  const mk = id => { const a = { uid: s.uid++, id, q: 300, traits: [] }; s.inv.push(a); return a; };
  const cases = [
    ['c_hammer', 'brkE', 30], ['c_furnace', 'upFire', 15], ['c_frost', 'upIce', 15], ['c_wind', 'ccStart', 2],
  ];
  for (const [id, key, want] of cases) {
    const a = mk(id);
    s.bond = { [id]: 25 }; // レベル4
    assert.equal(G.bondPerk(s, id), null, `${id} はレベル4では特典なし`);
    assert.equal(G.allyStats(s, a.uid).p[key] || 0, 0, `${id} はレベル4では ${key} が付かない`);
    s.bond = { [id]: 40 }; // レベル5
    assert.equal(G.bondPerk(s, id), RECIPES[id].role);
    assert.equal(G.allyStats(s, a.uid).p[key], want, `${id} はレベル5で ${key}+${want}`);
    assert.equal(G.BOND_PERK_TEXT[RECIPES[id].role].length > 0, true);
  }
  // 守り・回復の特典は戦闘の始まりに働く
  const g = mk('c_guard'), n = mk('c_nurse');
  s.bond = { c_guard: 25, c_nurse: 25 };
  s.party = [g.uid, n.uid];
  let b = startBattle(s, ['toad']);
  assert.equal(b.hero.barrier, 0, 'レベル4の守りは開幕の障壁なし');
  assert.equal(b.hero.revive, 0, 'レベル4の回復は復活なし');
  s.bond = { c_guard: 40, c_nurse: 40 };
  b = startBattle(s, ['toad']);
  assert.ok(b.hero.barrier > 0, 'レベル5の守りは開幕に障壁');
  assert.equal(b.hero.revive, 30, 'レベル5の回復は一度だけ復活(体力30%)');
  assert.equal(b.hero.barrier, Math.round(G.allyStats(s, g.uid).def * 1.6 + G.allyStats(s, g.uid).maxhp * 0.06));
});
test('仲間のパーツ: 同じ系列を3つ付けると体力・攻撃・防御が+5%になる', () => {
  const s = G.newGame();
  s.lv = 30;
  const a = { uid: s.uid++, id: 'c_hammer', q: 300, traits: [] };
  s.inv.push(a);
  const mk = id => { const p = { uid: s.uid++, id, q: 300, traits: [] }; s.inv.push(p); return p; };
  const base = G.allyStats(s, a.uid);
  assert.equal(G.partSet(s, a.uid), false, 'パーツなしではセットにならない');
  // 樫の系列(3段)の腕・外殻・心核
  const p1 = mk('p_arm1'), p2 = mk('p_shell1'), p3 = mk('p_heart1');
  G.setPart(s, a.uid, p1.uid); G.setPart(s, a.uid, p2.uid);
  assert.equal(G.partSet(s, a.uid), false, '2つだけではセットにならない');
  G.setPart(s, a.uid, p3.uid);
  assert.equal(G.partSet(s, a.uid), true, '同じ系列3つでセットになる');
  const up = G.allyStats(s, a.uid);
  assert.equal(up.set, true);
  for (const k of ['maxhp', 'atk', 'def']) assert.ok(Math.abs(up[k] / base[k] - 1.05) < 0.02, `${k} が約+5%: ${base[k]} -> ${up[k]}`);
  // 違う系列を混ぜるとセットにならない
  G.setPart(s, a.uid, mk('p_arm2').uid); // 鋼の腕(5段)に替える
  assert.equal(G.partSet(s, a.uid), false, '系列が違うとセットにならない');
  assert.equal(G.allyStats(s, a.uid).set, false);
  const down = G.allyStats(s, a.uid);
  for (const k of ['maxhp', 'atk', 'def']) assert.ok(Math.abs(down[k] / base[k] - 1) < 0.02, `${k} はセットなしでは変わらない`);
});
test('寄り道の主: 初回勝利だけ SP・ジェムと専用素材がもう1個もらえる', () => {
  const s = G.newGame();
  const elite = ELITE_IDS[0]; // 星呑み狼。専用素材は s0_4
  const sp0 = s.sp, gem0 = s.gem;
  const r1 = G.victory(s, [elite], () => 0.5);
  assert.equal(r1.eliteFirst.length, 1, '初回は初回報酬が出る');
  assert.equal(r1.eliteFirst[0].id, elite);
  assert.equal(r1.eliteFirst[0].sp, G.ELITE_FIRST_SP);
  assert.equal(r1.eliteFirst[0].gem, G.ELITE_FIRST_GEM);
  assert.equal(s.sp, sp0 + G.ELITE_FIRST_SP);
  assert.equal(s.gem, gem0 + G.ELITE_FIRST_GEM);
  assert.equal(s.eliteFirst[elite], true);
  // ふつうの落とし物2個 + 専用素材1個 + 初回のおまけ1個
  assert.equal(r1.drops.length, 4);
  assert.equal(r1.drops.filter(i => i.id === ENEMIES[elite].rare).length, 2, '専用素材が2個');
  assert.equal(r1.eliteFirst[0].item.id, ENEMIES[elite].rare);
  // 再戦では初回報酬は出ないが、段階1「手練れ」の再戦報酬が出る(落とし物は3個のまま)
  const sp1 = s.sp, gem1 = s.gem;
  const r2 = G.victory(s, [elite], () => 0.5);
  assert.deepEqual(r2.eliteFirst, [], '再戦では初回報酬なし');
  assert.equal(r2.eliteRematch.length, 1, '再戦1回目は段階1の報酬が出る');
  assert.equal(r2.eliteRematch[0].tierName, '手練れ');
  assert.equal(s.sp, sp1 + 20);
  assert.equal(s.gem, gem1 + 1);
  assert.equal(r2.drops.length, 3);
  // 雑魚・主の勝利では初回報酬は出ない
  assert.deepEqual(G.victory(s, ['toad'], () => 0.5).eliteFirst, []);
  assert.deepEqual(G.victory(s, [CHAPTERS[0].boss], () => 0.5).eliteFirst, []);
  // 旧セーブ相当(eliteFirst がない)でも動き、NG+ ではまたもらえる
  const old = G.newGame(); delete old.eliteFirst;
  assert.deepEqual(G.load(JSON.stringify(old)).eliteFirst, {});
  const r3 = G.victory(old, [elite], () => 0.5);
  assert.equal(r3.eliteFirst.length, 1);
  const next = G.startCycle(s);
  assert.deepEqual(next.eliteFirst, {});
  assert.equal(G.victory(next, [elite], () => 0.5).eliteFirst.length, 1, '新しい周回ではまた初回報酬が出る');
});
test('図鑑: めぐりの素材は天候条件が、敵の専用素材は地方名が出る', () => {
  const allVisited = Object.fromEntries(Object.keys(AREAS).map(a => [a, true]));
  const s = G.newGame();
  // めぐりの露(雨の日だけ)。行った地図では天候条件まで出る
  s.visited = allVisited;
  const rain = sources(s, 'y1_0').find(x => x.kind === '採取');
  assert.ok(rain, 'めぐりの露の採取の行がある');
  assert.ok(rain.how.includes('(2周目以降)'), '2周目以降と出る');
  assert.ok(rain.how.includes('雨のときだけ'), `雨の条件が出る: ${rain.how}`);
  // めぐり草(天候の条件なし)は条件が出ない
  const plain = sources(s, 'y0_0').find(x => x.kind === '採取');
  assert.ok(plain.how.includes('(2周目以降)'));
  assert.equal(plain.how.includes('のときだけ'), false, '天候の条件がない素材には出ない');
  // めぐり砂(霧の日だけ)・めぐり硝子(星降りのときだけ)
  assert.ok(sources(s, 'y4_0').find(x => x.kind === '採取').how.includes('霧のときだけ'));
  assert.ok(sources(s, 'y5_0').find(x => x.kind === '採取').how.includes('星降りのときだけ'));
  // ふつうの素材には天候条件が出ない
  assert.equal(sources(s, 'dew').find(x => x.kind === '採取').how.includes('のときだけ'), false);
  // 寄り道の主の専用素材。まだ行っていない地方でも地方名が出る(敵の名前は ???)
  const fresh = G.newGame(); // visited は atelier だけ
  const side = sources(fresh, 's0_4').find(x => x.kind === '専用の落とし物');
  assert.ok(side, '行っていなくても専用の落とし物の行がある');
  assert.equal(side.who, '???', '敵の名前はまだ ???');
  assert.ok(side.where.includes('の地方'), `地方名が出る: ${side.where}`);
  assert.equal(side.how, '倒すと必ず');
  // その地方に行けば、敵の名前と地図の名前が出る
  fresh.visited = { ...fresh.visited, s0m1: true };
  const met = sources(fresh, 's0_4').find(x => x.kind === '専用の落とし物');
  assert.equal(met.who, '星呑み狼');
  assert.ok(met.where.includes('流れ星の丘'), `地図の名前が出る: ${met.where}`);
  // 図鑑の分母は変わらない(表示だけの変更)
  assert.equal(G.codexTotal(), Object.keys(MATERIALS).length + Object.keys(RECIPES).length);
});
test('図鑑のごほうびは、見た品の数でSPがもらえる', () => {
  const s = G.newGame();
  assert.equal(G.claimCodex(s, 'c100'), false, 'まだ100品見ていない');
  assert.equal(G.claimCodex(s, 'nope'), false);
  s.seen = Object.fromEntries(Array.from({ length: 120 }, (_, i) => ['x' + i, true]));
  assert.equal(G.claimCodex(s, 'c100'), true);
  assert.equal(s.sp, 30 + 50);
  assert.equal(G.claimCodex(s, 'c100'), false, '二度目はもらえない');
  assert.equal(G.claimCodex(s, 'c250'), false, '250品には足りない');
  assert.equal(G.CODEX_MILESTONES.at(-1).need, G.codexTotal());
  assert.ok(G.CODEX_MILESTONES.every((m, i, l) => i === 0 || m.need > l[i - 1].need));
  const s2 = G.newGame(); delete s2.codexClaim;
  assert.deepEqual(G.load(JSON.stringify(s2)).codexClaim, {});
});
test('天気で採取が変わる', () => {
  const s = G.newGame();
  const sun = G.gather(s, 'r0m0', 'water', false, () => 0.5);
  s.weather = 'rain';
  const rain = G.gather(s, 'r0m0', 'water', false, () => 0.5);
  assert.ok(rain.length > sun.length, '雨の日の水場は多く採れる');
  s.weather = 'stars';
  const star = G.gather(s, 'r0m0', 'bush', false, () => 0.4);
  assert.ok(star.some(i => i.traits.length), '星降りの夜は特性が付きやすい');
  s.weather = 'sun';
  const plain = G.gather(s, 'r0m0', 'bush', false, () => 0.4);
  assert.ok(plain.every(i => !i.traits.length));
  assert.equal(G.rollWeather(() => 0.1), 'sun');
  assert.equal(G.rollWeather(() => 0.65), 'rain');
  assert.equal(G.rollWeather(() => 0.85), 'fog');
  assert.equal(G.rollWeather(() => 0.95), 'stars');
  assert.equal(G.weatherName('rain'), '雨');
  const s2 = G.newGame(); delete s2.weather; delete s2.weatherArea;
  const loaded = G.load(JSON.stringify(s2));
  assert.equal(loaded.weather, 'sun');
  assert.equal(loaded.weatherArea, '');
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
  const ok = new Set([...START_RECIPES, ...CHAPTERS.map(c => c.key), ...SKILLS.filter(k => k.eff.recipe).map(k => k.eff.recipe), ...Object.keys(RECIPES).filter(k => RECIPES[k].unlock || RECIPES[k].kind === 'explore' || RECIPES[k].secret), ...Object.values(RECIPES).flatMap(r => r.rings.filter(g => g.k === 'idea').map(g => g.v[0])), ...Object.keys(RECIPES).filter(k => RECIPES[k].spark)]);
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
  assert.equal(pointsOf({ elem }, high) - pointsOf({ elem }, low), 5);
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
test('装備の特性による道具の威力の伸びは+50%まで', () => {
  // 陽鏡(q500・威力768)の一撃が、装備の出目で seed 4 は約1000・seed 7 は約5000と5倍に振れ、
  // 主との戦いの手数が 27手〜5手にばらついたため、特性ぶんの伸びに上限を設けた
  const dmgOf = (weaponStats, first) => {
    const s = G.newGame();
    s.inv.push({ uid: 900, id: 'stoneshot', q: 100, traits: [], stats: { dmg: 100 } });
    s.pouch[0] = 900;
    if (weaponStats) { s.inv.push({ uid: 901, id: 'staff1', q: 100, traits: [], stats: weaponStats }); s.equip.weapon = 901; }
    if (first) { s.inv.push({ uid: 902, id: 'stoneshot', q: 100, traits: [], stats: first }); s.pouch[1] = 902; }
    const b = startBattle(s, ['treant']);
    b.cc = 10; const e = b.enemies[0]; e.def = 0; e.atk = 0; e.hp = e.maxhp = 900;
    const rnd = () => 0.5;
    if (first) { act(b, { type: 'item', slot: 1 }, rnd); b.cc = 10; }
    act(b, { type: 'item', slot: 0 }, rnd);
    return 900 - e.hp;
  };
  assert.equal(dmgOf(null), 100);
  assert.equal(dmgOf({ itemUp: 30 }), 130);
  assert.equal(dmgOf({ itemUp: 90 }), 150, 'itemUp 90でも+50%まで');
  assert.equal(dmgOf({ itemUp: 30, upBolt: 40 }), 150, '属性の伸びも合算して+50%まで');
  assert.equal(dmgOf({ itemUp: 90 }, { echo: 60 }), 210, 'echoは上限の別枠');
});
test('主への一撃は体力の2割まで', () => {
  // 弱点・崩れ・会心が重なった陽鏡の一撃(約8500)が主の体力の3分の1超を削り、手数が4手まで縮んだため
  const dmgOf = (id, hp) => {
    const s = G.newGame();
    s.inv.push({ uid: 900, id: 'stoneshot', q: 100, traits: [], stats: { dmg: 500 } });
    s.pouch[0] = 900;
    const b = startBattle(s, [id]);
    b.cc = 10; const e = b.enemies[0]; e.def = 0; e.atk = 0; e.hp = e.maxhp = hp;
    act(b, { type: 'item', slot: 0 }, () => 0.5);
    return hp - e.hp;
  };
  assert.equal(dmgOf(CHAPTERS[0].boss, 560), 112, '主は2割で止まる');
  assert.equal(dmgOf('treant', 900), 500, '道中の敵には上限なし');
});
test('崩しゲージは与えた傷の4割(弱点なら8割)溜まる', () => {
  // seed 4 章5では27手のあいだ主が一度も崩れず、崩れ特効が一度も働かなかったため
  const brOf = (id, stats) => {
    const s = G.newGame();
    s.inv.push({ uid: 900, id, q: 100, traits: [], stats });
    s.pouch[0] = 900;
    // 主(体力560・崩し上限188)で測る。道中の treant だと体力208・崩し上限82で
    // 一撃で崩れてゲージが0に戻ってしまうため。体力900にしても崩し上限は188のまま
    const b = startBattle(s, [CHAPTERS[0].boss]);
    b.cc = 10; const e = b.enemies[0]; e.def = 0; e.atk = 0; e.hp = e.maxhp = 900;
    act(b, { type: 'item', slot: 0 }, () => 0.5);
    return e.br;
  };
  assert.equal(brOf('stoneshot', { dmg: 100 }), 40, '弱点でない傷の4割');
  assert.equal(brOf('bomb', { dmg: 100 }), 120, '弱点の傷は150になり、その8割');
});
test('ユノの殴り・突きでは敵の防御は半分だけ効く', () => {
  // 序盤は攻撃14〜30に防御8〜22が重く、主との戦いが28〜30手まで延びていたため
  const dmgOf = (type) => {
    const s = G.newGame();
    s.inv.push({ uid: 901, id: 'staff1', q: 100, traits: [], stats: { atk: 90 } });
    s.equip.weapon = 901;
    const b = startBattle(s, ['treant']);
    b.cc = 10; const e = b.enemies[0]; e.def = 60; e.atk = 0; e.hp = e.maxhp = 900;
    act(b, { type }, () => 0.5);
    return 900 - e.hp;
  };
  assert.equal(dmgOf('attack'), 122, '殴りは((150-30)+15)の9割。樫の星杖は術杖');
  assert.equal(dmgOf('skill'), 320, '突きは(320-30)+30');
});
test('星喰いの体力は62000', () => {
  // 育った英雄(攻撃2387・主への傷+58%)と仲間の総力で4手で倒れてしまったため、36000から1.5倍にした
  assert.equal(ENEMIES.eater.hp, 62000);
  assert.equal(ENEMIES.eater.boss, true);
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
  const got = new Set([...TRAIT_POOLS.flat(), ...SIDE_TRAITS.flat(), ...CYCLE_TRAITS, ...Object.values(SECRET_TRAITS).flat()]);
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
test('依頼は章と前の依頼で開き、納品で報酬と次の依頼が出る', () => {
  const s = G.newGame();
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'a2')), 'wait');
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'b1')), 'locked');
  const a1 = G.REQUESTS.find(r => r.id === 'a1');
  assert.equal(G.deliver(s, 'a1').ok, false, '品がないと納められない');
  s.inv.push({ uid: s.uid++, id: 'salve', q: 20, traits: [] }); // 品質が足りない
  assert.equal(G.deliverableCount(s, a1), 0);
  s.inv.push({ uid: s.uid++, id: 'salve', q: 90, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'salve', q: 40, traits: [] });
  assert.equal(G.deliverableCount(s, a1), 2);
  const sp = s.sp, n = s.inv.length;
  const r = G.deliver(s, 'a1');
  assert.ok(r.ok, r.why);
  assert.equal(s.sp, sp + 40);
  assert.equal(s.inv.length, n - 2);
  assert.ok(!s.inv.some(i => i.id === 'salve' && i.q === 40), '品質の低いものから消費する');
  assert.ok(!s.inv.some(i => i.id === 'salve' && i.q === 90), '品質の高い方も二つ目として消費する');
  assert.ok(s.inv.some(i => i.id === 'salve' && i.q === 20), '品質が足りない品は残る');
  assert.equal(r.next?.id, 'a2');
  assert.deepEqual(G.availableRequests(s).map(x => x.id), ['a2']);
  assert.equal(G.deliver(s, 'a1').ok, false, '二度目は納められない');
});
test('依頼の定義は、その章までに手に入る品だけを要求する', () => {
  const ids = new Set();
  for (const r of G.REQUESTS) {
    assert.ok(!ids.has(r.id), '重複: ' + r.id); ids.add(r.id);
    if (r.cycle) {
      // めぐりの素材の依頼: 採れる素材で、その地方の章までに手に入るものに限る。
      // バッチ80からは周回限定レシピの品を納める依頼もある(巡りの品の収集家セイ)。
      // そちらはひらめきの素材がその章のめぐり素材で、その章までに作れるものに限る
      if (MATERIALS[r.item]) {
        const m = MATERIALS[r.item];
        assert.equal(m.source, 'cycle', r.id + ' はめぐりの素材ではない');
        assert.ok(m.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに採れない(tier ' + m.tier + ')');
      } else {
        const rec = RECIPES[r.item];
        assert.ok(rec, r.id + ' の品がない');
        assert.ok(!['key', 'explore'].includes(rec.kind), r.id + ' は物語の品');
        assert.equal(rec.cycle, 1, r.id + ' の品は周回限定でない');
        assert.ok(rec.spark, r.id + ' の品にひらめきの素材がない');
        assert.equal(MATERIALS[rec.spark].source, 'cycle', r.id + ' のひらめきの素材はめぐり素材でない');
        assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
      }
      assert.ok(r.cycle >= 1, r.id + ' は周回限定でない');
    } else {
      const rec = RECIPES[r.item];
      assert.ok(rec, r.id + ' の品がない');
      assert.ok(!['key', 'explore'].includes(rec.kind), r.id + ' は物語の品');
      assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
      assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
    }
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
    assert.ok(r.n >= 1 && r.reward.sp > 0 && r.reward.sp <= 600, r.id + ' の数と報酬がおかしい');
    if (r.reward.recipe) assert.ok(RECIPES[r.reward.recipe], r.id + ' の報酬レシピがない');
    for (const [gid] of r.reward.give || []) assert.ok(MATERIALS[gid] || RECIPES[gid], r.id + ' のお礼の品がない');
  }
  for (const c of G.REQUEST_CHAINS) assert.ok(G.REQUESTS.some(r => r.chain === c.id), c.id + ' の依頼がない');
  for (let i = 1; i < G.REQUESTS.length; i++) {
    const prev = G.REQUESTS[i - 1], cur = G.REQUESTS[i];
    if (prev.chain === cur.chain) assert.ok(cur.ch >= prev.ch, cur.id + ' は前の依頼より前の章に出る');
  }
});
test('お気に入りと使用中の品は納品できない', () => {
  const s = G.newGame();
  const a1 = G.REQUESTS.find(r => r.id === 'a1');
  const it = { uid: s.uid++, id: 'salve', q: 100, traits: [] }; s.inv.push(it);
  s.fav.salve = true;
  assert.equal(G.deliverableCount(s, a1), 0, 'お気に入りは納められない');
  delete s.fav.salve;
  s.pouch[0] = it.uid;
  assert.equal(G.deliverableCount(s, a1), 0, '使用中は納められない');
  s.pouch[0] = null;
  assert.equal(G.deliverableCount(s, a1), 1);
});
test('後の章の依頼は、連鎖を進めると報酬のレシピがひらめく', () => {
  const s = G.newGame(); s.chapter = 5;
  for (const id of ['b1', 'b2', 'b3', 'b4']) s.requests.done[id] = true;
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1', 'b5', 'c1', 'e1', 'p1', 'q1', 'r1', 's1', 't1', 'u1', 'v1', 'w1', 'x1', 'y1', 'z1', 'aa1', 'ab1', 'ad1'], '章が進んでも前の依頼が残れば次は出ない(薬師の最初の依頼も第2章から受付中。鏡ヶ湖の漁師の最初の依頼も第3章から受付中。露の森の木こりの最初の依頼も第2章から受付中。風見の丘の狩人の最初の依頼も第2章から受付中。風見の丘の風車守の最初の依頼も第2章から受付中。灯らずの鉱山の坑夫の最初の依頼も第4章から受付中。アトリエの村の木工職人の最初の依頼も第2章から受付中。星降り草原の機織り職人の最初の依頼も第2章から受付中。化石の谷の化石掘りの最初の依頼も第2章から受付中。朽ち船の入り江の漂着物集めの最初の依頼も第3章から受付中。湯けむりの隠れ里の湯守の最初の依頼も第4章から受付中。地底の大樹の樹守の最初の依頼も第5章から受付中。特性の鑑定士の最初の依頼も第3章から受付中。特性の目利きの最初の依頼も第6章から受付中。特性の語り部の最初の依頼も第6章から受付中)');
  assert.ok(!s.recipes.includes('elixir'));
  s.inv.push({ uid: s.uid++, id: 'mithrilplate', q: 300, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'mithrilplate', q: 260, traits: [] });
  const gem = s.gem;
  const r = G.deliver(s, 'b5');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.gem, 20); assert.equal(s.gem, gem + 20);
  assert.equal(r.reward.recipe, 'elixir');
  assert.ok(s.recipes.includes('elixir'));
  assert.equal(r.next, null, '連鎖の最後に次はない');
});
test('旧セーブ相当の状態でも依頼ボードが動く', () => {
  const s = G.newGame(); delete s.requests;
  const loaded = G.load(JSON.stringify(s));
  assert.deepEqual(loaded.requests, { done: {} });
  assert.deepEqual(G.availableRequests(loaded).map(r => r.id), ['a1']);
  loaded.inv.push({ uid: loaded.uid++, id: 'salve', q: 50, traits: [] });
  loaded.inv.push({ uid: loaded.uid++, id: 'salve', q: 50, traits: [] });
  assert.ok(G.deliver(loaded, 'a1').ok);
});
test('ニューゲーム＋は図鑑の知識だけ引き継ぎ、ほかははじめから', () => {
  const s = G.newGame();
  s.won = true; s.chapter = 8; s.lv = 20; s.sp = 500; s.gem = 40;
  s.seen = { dew: true, neutral: true, salve: true }; s.traitSeen = { q1: true, p2: true };
  s.made = { neutral: 500, salve: 300 }; s.codexClaim = { c100: true };
  s.fav = { salve: true }; s.favR = { bomb: true };
  s.inv.push({ uid: s.uid++, id: 'salve', q: 100, traits: [] });
  s.recipes.push('salve', 'bomb'); s.skills.push('cap1', 'uses1'); s.requests.done.a1 = true; s.rematch[CHAPTERS[0].boss] = 2;
  const n = G.startCycle(s);
  assert.equal(n.ngp, 1);
  assert.equal(G.cycleLabel(n), '2周目');
  assert.equal(n.sp, 30 + 100, '周回のごほうび SP は 100 × 周回数');
  assert.deepEqual(n.seen, s.seen); assert.deepEqual(n.traitSeen, s.traitSeen);
  assert.deepEqual(n.made, s.made); assert.deepEqual(n.codexClaim, s.codexClaim);
  assert.deepEqual(n.fav, s.fav); assert.deepEqual(n.favR, s.favR);
  assert.equal(n.won, false); assert.equal(n.chapter, 0); assert.equal(n.lv, 1); assert.equal(n.gem, 0);
  assert.deepEqual(n.recipes, G.newGame().recipes, 'レシピははじめから');
  assert.deepEqual(n.skills, []); assert.deepEqual(n.requests, { done: {} });
  assert.deepEqual(n.rematch, {}); assert.equal(n.inv.length, G.newGame().inv.length);
  assert.equal(G.claimCodex(n, 'c100'), false, '受け取ったごほうびは二度もらえない');
  const n2 = G.startCycle(n);
  assert.equal(n2.ngp, 2); assert.equal(n2.sp, 30 + 200);
  assert.deepEqual(n2.seen, s.seen);
});
test('周回で敵は強くなり、再戦の主とは掛け算で重なる。初回は変わらない', () => {
  const boss = CHAPTERS[0].boss, base = ENEMIES[boss];
  const s0 = G.newGame();
  const b0 = startBattle(s0, [boss, 'puyo']).enemies;
  assert.equal(b0[0].hp, base.hp); assert.equal(b0[0].atk, base.atk); assert.equal(b0[0].def, base.def);
  const puyo = ENEMIES.puyo;
  assert.equal(b0[1].hp, puyo.hp, '初回の道中の敵も変わらない');
  const s1 = G.newGame(); s1.ngp = 1;
  const b1 = startBattle(s1, [boss, 'puyo']).enemies;
  assert.equal(b1[0].hp, Math.round(base.hp * 1.25));
  assert.equal(b1[0].atk, Math.round(base.atk * 1.1));
  assert.equal(b1[0].def, Math.round(base.def * 1.1));
  assert.equal(b1[1].hp, Math.round(puyo.hp * 1.25), '道中の敵も周回で強くなる');
  const s2 = G.newGame(); s2.ngp = 2; s2.rematch[boss] = 1;
  const b2 = startBattle(s2, [boss]).enemies[0];
  assert.equal(b2.hp, Math.round(base.hp * 1.5 * 1.5), '再戦+50% と 2周回+50% が掛け算');
  assert.equal(b2.atk, Math.round(base.atk * 1.25 * 1.2));
  assert.equal(b2.def, Math.round(base.def * 1.2 * 1.2));
});
test('旧セーブ相当の状態でも周回数は0として動き、周回中のセーブも読める', () => {
  const s = G.newGame(); delete s.ngp;
  const loaded = G.load(JSON.stringify(s));
  assert.equal(loaded.ngp, 0);
  assert.equal(G.cycleLabel(loaded), '1周目');
  const b = startBattle(loaded, ['puyo']).enemies[0];
  assert.equal(b.hp, ENEMIES.puyo.hp);
  loaded.won = true;
  const n = G.startCycle(loaded);
  const round = G.load(JSON.stringify(n));
  assert.equal(round.ngp, 1);
  assert.equal(round.sp, 130);
  assert.deepEqual(round.seen, n.seen);
  const b2 = startBattle(round, ['puyo']).enemies[0];
  assert.equal(b2.hp, Math.round(ENEMIES.puyo.hp * 1.25), '読み直した周回中の記録でも敵が強い');
});
test('2周目で「めぐり」の素材が採れ、1周目では出ない。天気が合うものだけ', () => {
  const s = G.newGame();
  // 1周目: 乱数を回して何度採っても周回限定の素材は出ない
  let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 100; i++) assert.ok(G.gather(s, 'r0m0', 'bush', false, rnd).every(x => !x.id.startsWith('y')));
  // 2周目: 乱数が小さいと「めぐり」の素材が出る
  const s2 = G.newGame(); s2.ngp = 1;
  const got = G.gather(s2, 'r0m0', 'bush', false, () => 0.05);
  assert.ok(got.length > 0 && got.every(x => x.id === 'y0_0'), '2周目の草むらでめぐり草が出る');
  assert.ok(got[0].traits.includes('y_star'), 'めぐり草には周回限定の特性が付く');
  // 天気: めぐりの露は雨の日だけ
  const s3 = G.newGame(); s3.ngp = 1; s3.weather = 'sun';
  assert.ok(G.gather(s3, 'r1m0', 'water', false, () => 0.05).every(x => x.id !== 'y1_0'), '晴れの日はめぐりの露は出ない');
  s3.weather = 'rain';
  assert.ok(G.gather(s3, 'r1m0', 'water', false, () => 0.05).some(x => x.id === 'y1_0'), '雨の日はめぐりの露が出る');
});
test('周回限定の特性は、周回限定の素材の候補に入り、レベルも上がる', () => {
  assert.ok(G.traitCands('y0_0').some(t => t.startsWith('y_')));
  assert.ok(G.traitCands('y8_0').some(t => t.startsWith('y_')));
  assert.ok(!G.traitCands('dew').some(t => t.startsWith('y_')), 'ふつうの素材には付かない');
  assert.ok(traitEff('y_star', 3).expUp > traitEff('y_star').expUp);
  assert.ok(traitEff('y_edge', 5).atkP > traitEff('y_edge', 3).atkP);
});
test('周回限定のレシピは、2周目以降に素材を手に入れて初めてひらめく', () => {
  const s = G.newGame(); s.chapter = 8;
  assert.ok(!G.note(s, [{ id: 'y8_0' }]).includes('cyc_charm'), '1周目ではひらめかない');
  assert.ok(!s.recipes.includes('cyc_charm'));
  s.ngp = 1;
  assert.ok(G.note(s, [{ id: 'y8_0' }]).includes('cyc_charm'), '2周目ならひらめく');
  const s2 = G.newGame(); s2.ngp = 1; s2.chapter = 3;
  assert.ok(!G.note(s2, [{ id: 'y4_0' }]).includes('cyc_brick'), '章が足りないとひらめかない');
  s2.chapter = 4;
  assert.ok(G.note(s2, [{ id: 'y4_0' }]).includes('cyc_brick'));
  const s3 = G.newGame(); s3.ngp = 1; s3.chapter = 7;
  assert.ok(G.note(s3, [{ id: 'y7_0' }]).includes('cyc_firework'));
});
test('周回限定の特性から合成特性が生まれる。第6章まで解けない', () => {
  assert.ok(fuse(['q2', 'gq2', 'y_star'], 8).includes('u13'));
  assert.ok(!fuse(['q2', 'gq2', 'y_star'], 5).includes('u13'));
});
test('相場は章と天気で決定的に決まり、0.7〜1.5に収まる', () => {
  const s = G.newGame();
  for (const c of G.MARKET_CATS) assert.equal(G.marketRate(s, c), 1, '第1章・晴れはすべて相場1.0');
  s.weather = 'rain';
  assert.equal(G.marketRate(s, 'water'), 1.3);
  assert.equal(G.marketRate(s, 'fish'), 1.3);
  assert.equal(G.marketRate(s, 'powder'), 0.8);
  s.weather = 'fog';
  assert.equal(G.marketRate(s, 'gem'), 1.3);
  assert.equal(G.marketRate(s, 'part'), 1.3);
  s.weather = 'stars';
  assert.equal(G.marketRate(s, 'water'), 1, '星降りの夜は相場そのものは変わらない');
  // 章の地合い: 草花は第2〜4章が旬(×1.2)、旬を過ぎると×0.9
  s.weather = 'sun'; s.chapter = 2;
  assert.equal(G.marketRate(s, 'plant'), 1.2);
  s.chapter = 4;
  assert.equal(G.marketRate(s, 'plant'), 0.9);
  // 乱数なし: 同じ状態なら同じ倍率。すべての章・天気・飽和で上下限に収まる
  for (let ch = 0; ch <= 8; ch++) for (const w of ['sun', 'rain', 'fog', 'stars']) {
    s.chapter = ch; s.weather = w; s.market = { ch, counts: Object.fromEntries(G.MARKET_CATS.map(c => [c, 10])) };
    for (const c of G.MARKET_CATS) { const r = G.marketRate(s, c); assert.ok(r >= 0.7 && r <= 1.5, `${c} ${ch}章 ${w}: ${r}`); assert.equal(G.marketRate(s, c), r, '決定的'); }
  }
  assert.equal(G.marketRate(s, 'nope'), 1, '相場のない分類は1.0');
});
test('相場が高い章では依頼の報酬が増え、納めるとその分類の相場が少し下がる', () => {
  const s = G.newGame(); s.chapter = 2; // 草花が旬(×1.2)
  const a1 = G.REQUESTS.find(r => r.id === 'a1');
  assert.equal(G.marketCatOf('salve'), 'plant');
  assert.equal(G.marketRate(s, 'plant'), 1.2);
  s.inv.push({ uid: s.uid++, id: 'salve', q: 90, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'salve', q: 40, traits: [] });
  const sp = s.sp;
  const r = G.deliver(s, 'a1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.rate, 1.2);
  assert.equal(r.reward.sp, 48, '40 × 1.2');
  assert.equal(s.sp, sp + 48);
  assert.equal(G.marketRate(s, 'plant'), 1.14, '1回納めたので飽和で×0.95');
  // 違う分類の相場は変わらない
  assert.equal(G.marketRate(s, 'water'), 1.2, '水も旬だが納めていないので下がらない');
  // 章が進むと飽和は元に戻る
  s.chapter = 3;
  assert.equal(G.marketRate(s, 'plant'), 1.2);
});
test('めぐりの素材の依頼は2周目以降にしか出ない', () => {
  const s = G.newGame();
  const d1 = G.REQUESTS.find(r => r.id === 'd1');
  assert.equal(G.requestState(s, d1), 'cycle', '1周目では出ない');
  assert.ok(!G.availableRequests(s).some(r => r.id === 'd1'));
  assert.equal(G.deliver(s, 'd1').ok, false, '1周目では納められない');
  s.ngp = 1; s.chapter = 2;
  assert.equal(G.requestState(s, d1), 'open');
  s.inv.push({ uid: s.uid++, id: 'y0_0', q: 90, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'y0_0', q: 40, traits: [] });
  const sp = s.sp;
  const r = G.deliver(s, 'd1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.rate, 1.26, 'めぐり草は草花で、第3章は旬(×1.2)、2周目で基準が+5%');
  assert.equal(r.reward.sp, 101, '80 × 1.26');
  assert.equal(s.sp, sp + 101);
  assert.equal(r.next?.id, 'd2', '次の依頼が出る');
  // 連鎖の最後まで進めると次はない
  for (const id of ['d2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8']) s.requests.done[id] = true;
  s.chapter = 8;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'd9')), 'open');
  s.inv.push({ uid: s.uid++, id: 'y8_0', q: 300, traits: [] });
  const last = G.deliver(s, 'd9');
  assert.ok(last.ok, last.why);
  assert.equal(last.next, null, '連鎖の最後に次はない');
});
test('薬師セラの依頼は第2章から開き、連鎖で進む', () => {
  const s = G.newGame();
  const e1 = G.REQUESTS.find(r => r.id === 'e1');
  assert.equal(G.requestState(s, e1), 'locked', '第1章ではまだ出ない');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 2; // e2 は第3章からなので、e1 を納めた直後に次が出るのは第3章以降
  assert.equal(G.requestState(s, e1), 'open');
  s.inv.push({ uid: s.uid++, id: 'herbtea', q: 90, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'herbtea', q: 70, traits: [] });
  const sp = s.sp, gem = s.gem;
  const r = G.deliver(s, 'e1');
  assert.ok(r.ok, r.why);
  // 第2章は草花が旬(×1.2)で、薬草茶は草花のため報酬が増える
  assert.equal(r.reward.sp, 108, '90 × 1.2');
  assert.equal(r.reward.gem, 4, '3 × 1.2 を四捨五入');
  assert.equal(s.sp, sp + 108); assert.equal(s.gem, gem + 4);
  assert.equal(r.next?.id, 'e2', '次の依頼が出る');
  // 連鎖の最後まで進めると次はない
  for (const id of ['e2', 'e3', 'e4', 'e5']) s.requests.done[id] = true;
  s.chapter = 8;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'e6')), 'open');
  s.inv.push({ uid: s.uid++, id: 'ambrosia', q: 500, traits: [] });
  const last = G.deliver(s, 'e6');
  assert.ok(last.ok, last.why);
  assert.equal(last.next, null, '連鎖の最後に次はない');
});
test('周回を重ねると相場の基準が少しずつ上がる(上限+20%)', () => {
  const s = G.newGame(); s.chapter = 2;
  assert.equal(G.marketRate(s, 'plant'), 1.2, '1周目は旬の×1.2');
  s.ngp = 1;
  assert.equal(G.marketRate(s, 'plant'), 1.26, '2周目は+5%');
  s.ngp = 4;
  assert.equal(G.marketRate(s, 'plant'), 1.44, '5周目で+20%');
  s.ngp = 10;
  assert.equal(G.marketRate(s, 'plant'), 1.44, 'それ以上は上がらない');
  // すべての章・周回で上下限に収まる
  for (let ch = 0; ch <= 8; ch++) for (const ngp of [0, 1, 4]) for (const w of ['sun', 'rain', 'fog', 'stars']) {
    s.chapter = ch; s.ngp = ngp; s.weather = w;
    for (const c of G.MARKET_CATS) { const r = G.marketRate(s, c); assert.ok(r >= 0.7 && r <= 1.5, `${c} ${ch}章 ${ngp + 1}周目 ${w}: ${r}`); }
  }
});
test('ジェム還元は相場で少し増え、複製コストは変わらない', () => {
  const s = G.newGame();
  const it = { uid: 1, id: 'moondew', q: 400, traits: [] }; // 還元の基準額 8+1+1=10
  assert.equal(G.gemBaseValue(it), 10);
  assert.equal(G.gemValue(it), 10, 'セーブを渡さないと相場なし');
  assert.equal(G.dupCost(it), 46);
  s.weather = 'rain'; // 水は×1.3 → 還元は半分だけ効いて×1.15
  assert.equal(G.gemValue(it, s), 11);
  assert.equal(G.dupCost(it), 46, '複製のコストは天気では変わらない');
  s.weather = 'sun';
  assert.equal(G.gemValue(it, s), 10);
});
test('星降りの夜は特性付きの品の還元が増える', () => {
  const s = G.newGame(); s.weather = 'stars';
  const plain = { uid: 1, id: 'moondew', q: 400, traits: [] };
  const withTrait = { uid: 2, id: 'moondew', q: 400, traits: ['q1'] };
  assert.equal(G.gemValue(plain, s), 10, '特性なしは変わらない');
  assert.equal(G.gemValue(withTrait, s), 13, '10 × 1.3');
});
test('還元でも相場が下がり、旧セーブと周回でも相場が正しくなる', () => {
  const s = G.newGame(); s.dupPot = true;
  const it = { uid: s.uid++, id: 'moondew', q: 400, traits: [] }; s.inv.push(it);
  const gem = s.gem;
  assert.ok(G.reduce(s, it.uid));
  assert.equal(s.gem, gem + 10);
  assert.equal(G.marketRate(s, 'water'), 0.95, '1回還したので飽和で×0.95');
  // 旧セーブ相当(相場の項目なし)でも補完されて動く
  const s2 = G.newGame(); delete s2.market;
  const loaded = G.load(JSON.stringify(s2));
  assert.deepEqual(loaded.market, { ch: 0, counts: {} });
  assert.equal(G.marketRate(loaded, 'water'), 1);
  // 周回を始めると相場ははじめから(飽和は消えるが、2周目の基準+5%は付く)
  const s3 = G.newGame(); s3.won = true; s3.market = { ch: 5, counts: { water: 4 } };
  const next = G.startCycle(s3);
  assert.deepEqual(next.market, { ch: 0, counts: {} });
  assert.equal(G.marketRate(next, 'water'), 1.05);
});
test('繰り返し依頼は章と周回数から決定的に決まり、旬の分類の品だけを要求する', () => {
  for (let ch = 0; ch <= 8; ch++) for (const ngp of [0, 1, 2]) {
    const s = G.newGame(); s.chapter = ch; s.ngp = ngp;
    const reps = G.repeatRequests(s);
    // 同じ状態なら同じ依頼。乱数を使わない
    assert.deepEqual(G.repeatRequests(s).map(r => r.id), reps.map(r => r.id), `第${ch + 1}章 ${ngp + 1}周目`);
    const prime = G.primeCatsOf(ch);
    if (!prime.length) { assert.deepEqual(reps, [], `第${ch + 1}章は旬の分類がない`); continue; }
    assert.equal(reps.length, 3, `第${ch + 1}章は3件`);
    const ids = new Set();
    for (const [slot, r] of reps.entries()) {
      assert.ok(!ids.has(r.item), '重複: ' + r.item); ids.add(r.item);
      assert.equal(r.id, `rp${ch}c${ngp}s${slot}`);
      assert.ok(r.n >= 1 && r.n <= 3, r.id + ' の個数 ' + r.n);
      assert.ok(r.q >= 10 && r.q <= CAPS[ch], r.id + ' の品質 ' + r.q + ' は第' + (ch + 1) + '章の上限 ' + CAPS[ch] + ' を超える');
      // 固定依頼と同じ制約: その章までに手に入る品だけ
      const rec = RECIPES[r.item];
      assert.ok(rec, r.id + ' の品がない');
      assert.ok(!['key', 'explore'].includes(rec.kind), r.id + ' は物語の品');
      assert.ok(rec.tier <= ch, r.id + ' は第' + (ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
      assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
      // 旬の分類の品に限る
      const cat = G.marketCatOf(r.item);
      assert.ok(prime.includes(cat), r.id + ' の分類 ' + cat + ' は第' + (ch + 1) + '章の旬ではない');
      // 報酬は tier に応じた SP とジェムだけ(レシピ・素材のお礼はない)
      assert.equal(r.reward.sp, 20 + rec.tier * 20, r.id + ' の SP');
      assert.equal(r.reward.gem, rec.tier < 2 ? 0 : rec.tier < 4 ? 1 : rec.tier < 6 ? 2 : 3, r.id + ' のジェム');
      assert.ok(!r.reward.recipe && !r.reward.give, r.id + ' にレシピ・素材のお礼がある');
    }
  }
  // 章が変わると依頼も変わり、周回が変わると選び直される
  const a = G.newGame(); a.chapter = 2;
  const b = G.newGame(); b.chapter = 3;
  assert.notDeepEqual(G.repeatRequests(a).map(r => r.item), G.repeatRequests(b).map(r => r.item));
  const c = G.newGame(); c.chapter = 2; c.ngp = 1;
  assert.notDeepEqual(G.repeatRequests(a).map(r => r.item), G.repeatRequests(c).map(r => r.item));
});
test('繰り返し依頼は何度でも納められ、納めるたびに相場が下がって報酬も減る', () => {
  const s = G.newGame(); s.chapter = 2; // 草花・水が旬(×1.2)
  const reps = G.repeatRequests(s);
  assert.equal(reps.length, 3);
  const r = reps[0];
  const cat = G.marketCatOf(r.item);
  assert.ok(G.primeCatsOf(2).includes(cat));
  assert.equal(G.marketRate(s, cat), 1.2);
  assert.equal(G.deliverRepeat(s, 'ない依頼').ok, false);
  assert.equal(G.deliverRepeat(s, r.id).ok, false, '品がないと納められない');
  const give = n => { for (let i = 0; i < n; i++) s.inv.push({ uid: s.uid++, id: r.item, q: r.q + 10, traits: [] }); };
  give(r.n);
  const sp = s.sp, gem = s.gem, n0 = s.inv.length;
  const first = G.deliverRepeat(s, r.id);
  assert.ok(first.ok, first.why);
  assert.equal(first.reward.rate, 1.2);
  assert.equal(first.reward.sp, Math.round(r.reward.sp * 1.2));
  assert.equal(first.reward.gem, Math.round(r.reward.gem * 1.2));
  assert.equal(s.sp, sp + first.reward.sp);
  assert.equal(s.gem, gem + first.reward.gem);
  assert.equal(s.inv.length, n0 - r.n, '納めた分だけ減る');
  assert.equal(G.marketRate(s, cat), 1.14, '1回納めたので飽和で×0.95');
  // 同じ依頼がまた受けられる(連鎖の進行はない)
  give(r.n);
  const second = G.deliverRepeat(s, r.id);
  assert.ok(second.ok, second.why);
  assert.equal(second.reward.rate, 1.14);
  assert.ok(second.reward.sp <= first.reward.sp, '相場が下がったので報酬も減る');
  assert.equal(G.marketRate(s, cat), 1.08, '2回納めたのでさらに下がる');
  // 品質の低いものから消費する
  s.inv.push({ uid: s.uid++, id: r.item, q: r.q - 5, traits: [] });
  const before = s.inv.length;
  give(r.n);
  assert.ok(G.deliverRepeat(s, r.id).ok);
  assert.equal(s.inv.length, before + r.n - r.n);
  assert.ok(s.inv.some(i => i.id === r.item && i.q === r.q - 5), '品質が足りない品は残る');
});
test('繰り返し依頼はセーブに追加の項目を要せず、読み直しても同じ依頼が出る', () => {
  const s = G.newGame(); s.chapter = 3;
  const before = G.repeatRequests(s).map(r => r.id);
  const loaded = G.load(JSON.stringify(s));
  assert.deepEqual(G.repeatRequests(loaded).map(r => r.id), before);
  // 納めた回数は相場のカウンタに残る(セーブ済みの market.counts の範囲内)
  const r = G.repeatRequests(loaded)[0];
  for (let i = 0; i < r.n; i++) loaded.inv.push({ uid: loaded.uid++, id: r.item, q: r.q + 10, traits: [] });
  assert.ok(G.deliverRepeat(loaded, r.id).ok);
  const reloaded = G.load(JSON.stringify(loaded));
  assert.deepEqual(G.repeatRequests(reloaded).map(x => x.id), before, '読み直しても依頼は同じ');
  assert.equal(G.marketRate(reloaded, G.marketCatOf(r.item)), G.marketRate(loaded, G.marketCatOf(r.item)), '飽和もセーブに残る');
});
test('宝箱から1周目では「めぐり」の素材は出ない', () => {
  const s = G.newGame();
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 50; i++) {
    const out = G.openChest(s, 'r0m0:' + i, 'r0m0', rnd);
    assert.ok(out && out.every(x => !x.id.startsWith('y')));
  }
  // 2周目なら出る(特別な品の2番目がめぐり草)
  const s2 = G.newGame(); s2.ngp = 1;
  const out = G.openChest(s2, 'r0m0:0,0', 'r0m0', () => 0.4);
  assert.ok(out.some(x => x.id === 'y0_0'), '2周目の宝箱からめぐり草が出る');
});
test('主への挑戦は、その章に見合う段の攻撃道具ができてから', () => {
  const put = (s, id, dmg) => { const it = { uid: s.uid++, id, q: 300, traits: [], stats: { dmg } }; s.inv.push(it); return it.uid; };
  const s = G.newGame(); s.chapter = 4; // 章5: 段3以上の道具が要る
  s.pouch[0] = put(s, 'tidebomb', 316); // 段2の道具だけ
  assert.equal(bossReady(s), false, '前の段の道具だけでは挑まない');
  s.pouch[1] = put(s, 'sunmirror', 768); // 段4の道具がある
  assert.equal(bossReady(s), true);
  const s1 = G.newGame(); s1.chapter = 0; // 章1: 段0の道具でよい
  s1.pouch[0] = put(s1, 'bomb', 100);
  assert.equal(bossReady(s1), true);
  // 回復だけでは挑まない
  const s2 = G.newGame(); s2.chapter = 4;
  s2.pouch[0] = put(s2, 'tonic', 0);
  assert.equal(bossReady(s2), false);
});
test('よろず屋の基準価格は (tier+1)×10 + floor(品質/10)', () => {
  assert.equal(G.shopBasePrice('dew', 30), 13, 'tier 0・品質30');
  assert.equal(G.shopBasePrice('starsand', 400), 130, 'tier 8・品質400');
  assert.equal(G.shopBasePrice('dew', 35), 13, '端数は切り捨て(35 -> 3)');
  assert.equal(G.shopBasePrice('dew', 39), 13);
  assert.equal(G.shopBasePrice('dew', 40), 14);
  assert.equal(G.shopBasePrice('moondew', 100), 30, 'tier 1・品質100');
});
test('よろず屋の品の品質は min(章の上限, 30+40×tier)', () => {
  const s = G.newGame();
  assert.equal(G.shopQuality(s, 0), 30);
  assert.equal(G.shopQuality(s, 1), 70);
  assert.equal(G.shopQuality(s, 8), 100, '第1章では上限100で切る');
  s.chapter = 8;
  assert.equal(G.shopQuality(s, 0), 30);
  assert.equal(G.shopQuality(s, 8), 350, '第9章の tier 8 は 350');
  s.chapter = 3;
  assert.equal(G.shopQuality(s, 3), 150);
});
test('よろず屋の品揃えは章が進むと増え、周回限定・敵の専用素材は含まれず、決定的', () => {
  const s = G.newGame();
  const ch0 = G.shopStock(s);
  // バッチ93で中間素材が品揃えに加わったため、第1章は 18 → 27品になった(仕様変更への追従)
  assert.equal(ch0.length, 27, '第1章は tier 0 の素材と中間素材');
  assert.ok(ch0.every(x => (MATERIALS[x.id]?.tier ?? RECIPES[x.id].tier) === 0));
  assert.ok(ch0.every(x => x.q === 30 && x.price === G.shopPrice(s, x.id, x.q)));
  // tier 順・id 順に並んでいる
  const keys = ch0.map(x => [MATERIALS[x.id]?.tier ?? RECIPES[x.id].tier, x.id]);
  assert.deepEqual(keys, [...keys].sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)));
  // 章が進むと増える
  const counts = [];
  for (let ch = 0; ch <= 8; ch++) { s.chapter = ch; counts.push(G.shopStock(s).length); }
  // 硬い素材(熔け火石・透き魚)は、その章のあいだは売らない(仕様変更への追従)
  assert.deepEqual(counts, [27, 57, 85, 112, 139, 169, 195, 223, 251]);
  for (let i = 1; i < counts.length; i++) assert.ok(counts[i] > counts[i - 1]);
  // 周回限定・敵の専用素材はどの章でも含まれない
  for (let ch = 0; ch <= 8; ch++) {
    s.chapter = ch;
    assert.ok(G.shopStock(s).every(x => MATERIALS[x.id]?.source !== 'cycle' && MATERIALS[x.id]?.source !== 'rare'), '第' + (ch + 1) + '章');
    assert.ok(!G.shopStock(s).some(x => x.id === 'y0_0'), 'めぐり草は出ない');
  }
  // 決定的: 同じセーブで2回呼んで同一
  s.chapter = 5; s.weather = 'rain'; s.ngp = 2;
  assert.deepEqual(G.shopStock(s), G.shopStock(s));
  // 読み直しても同じ品揃え(セーブへの追加項目なし)
  assert.deepEqual(G.shopStock(G.load(JSON.stringify(s))), G.shopStock(s));
});
test('よろず屋の買値は基準価格×相場で、天気で変わり、1以上', () => {
  const s = G.newGame(); // 第1章・晴れは相場1.0
  assert.equal(G.shopPrice(s, 'dew', 30), 13, '水は晴れで相場1.0');
  s.weather = 'rain';
  assert.equal(G.shopPrice(s, 'dew', 30), 17, '雨の水は×1.3で高くなる(13×1.3=16.9→17)');
  assert.ok(G.shopPrice(s, 'dew', 30) > G.shopBasePrice('dew', 30));
  s.chapter = 3; // 火種が旬を過ぎる前・雨で×0.8
  assert.equal(G.shopPrice(s, 'coal', 150), 44, '雨の火種は×0.8で安くなる(55×0.8=44)');
  assert.ok(G.shopPrice(s, 'coal', 150) < G.shopBasePrice('coal', 150));
  s.weather = 'sun';
  assert.equal(G.shopPrice(s, 'coal', 150), 55, '晴れなら基準価格どおり');
  // すべての章・天気で価格は1以上
  for (let ch = 0; ch <= 8; ch++) for (const w of ['sun', 'rain', 'fog', 'stars']) {
    s.chapter = ch; s.weather = w;
    for (const x of G.shopStock(s)) assert.ok(x.price >= 1, `${x.id} ${ch}章 ${w}: ${x.price}`);
  }
});
test('よろず屋で買うとSPが減り、品が持ち物に入り、図鑑に記録される', () => {
  const s = G.newGame();
  assert.equal(s.seen.cotton, undefined, 'わたげ花はまだ見ていない');
  const entry = G.shopStock(s).find(x => x.id === 'cotton');
  assert.ok(entry);
  const sp = s.sp, n = s.inv.length, uid = s.uid;
  const r = G.buyFromShop(s, 'cotton');
  assert.ok(r.ok, r.why);
  assert.equal(r.price, entry.price);
  assert.equal(r.item.id, 'cotton');
  assert.equal(r.item.q, entry.q, '買った品の品質は品揃えの品質と一致する');
  assert.equal(r.item.uid, uid);
  assert.deepEqual(r.item.traits, []);
  assert.equal(s.sp, sp - entry.price);
  assert.equal(s.inv.length, n + 1);
  assert.ok(s.inv.some(i => i.uid === r.item.uid && i.id === 'cotton' && i.q === entry.q));
  assert.equal(s.seen.cotton, true, '図鑑に記録される');
  // 在庫は無制限: もう1個買える
  s.sp = 999;
  const r2 = G.buyFromShop(s, 'cotton');
  assert.ok(r2.ok, r2.why);
  assert.equal(s.inv.filter(i => i.id === 'cotton').length, 2);
});
test('よろず屋でSP不足・品揃えにない品は買えず、SP・持ち物が変わらない', () => {
  const s = G.newGame();
  const sp = s.sp, inv = [...s.inv], uid = s.uid;
  // SP不足
  s.sp = 5;
  const poor = G.buyFromShop(s, 'cotton');
  assert.equal(poor.ok, false);
  assert.ok(poor.why);
  assert.equal(s.sp, 5);
  assert.deepEqual(s.inv, inv);
  assert.equal(s.uid, uid);
  // 品揃えにない品: まだ章が足りない素材
  s.sp = 999;
  const early = G.buyFromShop(s, 'moondew');
  assert.equal(early.ok, false);
  assert.equal(s.sp, 999);
  assert.deepEqual(s.inv, inv);
  // 品揃えにない品: 周回限定の素材(第9章でも店には出ない)
  s.chapter = 8;
  const cyc = G.buyFromShop(s, 'y0_0');
  assert.equal(cyc.ok, false);
  assert.equal(s.sp, 999);
  assert.deepEqual(s.inv, inv);
  // 品揃えにない品: 敵の専用素材
  const rare = G.buyFromShop(s, 'd_puyo');
  assert.equal(rare.ok, false);
  assert.equal(s.sp, 999);
  assert.deepEqual(s.inv, inv);
  // ない品
  assert.equal(G.buyFromShop(s, 'ない品').ok, false);
  assert.equal(s.sp, 999);
  assert.deepEqual(s.inv, inv);
  // SPちょうどなら買える
  s.chapter = 0;
  const entry = G.shopStock(s).find(x => x.id === 'cotton');
  s.sp = entry.price;
  assert.ok(G.buyFromShop(s, 'cotton').ok);
  assert.equal(s.sp, 0);
});
console.log(n + ' tests OK');

// ---- 品質ランクと装備の数値の内訳 ----
{
  const assert2 = (await import('node:assert/strict')).default;
  const A = await import('../src/alchemy.js');
  for (const [q, rank, bonus] of [[149, 'D', 0], [150, 'C', 1], [250, 'B', 2], [350, 'A', 3], [600, 'S', 4], [850, 'SS', 5], [999, 'SS', 5]]) {
    assert2.equal(A.rankOf(q), rank, `品質${q}のランク`);
    assert2.equal(A.elemBonus(q), bonus, `品質${q}の属性の上乗せ`);
  }
  const empty = A.statRows('staff1', A.evaluate('staff1', [], { cap: 999 }));
  const atk = empty.find(r => r.k === 'atk');
  assert2.ok(atk && atk.base === 0 && atk.now === 0 && atk.min > 0 && atk.max > atk.min, '何も入れなくても攻撃の基礎値の幅が出る');
  const rows = A.statRows('staff1', { effects: { atk: 10 }, quality: 500 });
  assert2.equal(rows.find(r => r.k === 'atk').now, 30, '品質500で3倍');
  console.log('rank / statRows OK');
}

// ---- 効き目の頭打ちと、リビルドの品質 ----
{
  const assert2 = (await import('node:assert/strict')).default;
  const A = await import('../src/alchemy.js');
  assert2.equal(A.limit('noPoison', 137), 100);
  assert2.equal(A.limit('resIce', 114), 80);
  assert2.equal(A.limit('upFire', 96, 'weapon'), 50);
  assert2.equal(A.limit('upFire', 96, 'companion'), 96, '仲間の属性の伸びは切らない');
  assert2.equal(A.limit('atk', 165, 'weapon'), 165);
  for (const [id, r] of Object.entries(RECIPES)) {
    if (!r.grant) continue;
    const [k, v] = A.grantOf({ id, q: 999 });
    assert2.equal(v, A.limit(k, v), `${id} の素材効果が上限を超えない`);
  }
  const s = G.newGame();
  s.recipes.push('staff1'); s.skills = ['rebuild']; s.chapter = 1;
  const put = (id, q) => { const it = { uid: s.uid++, id, q, traits: [] }; s.inv.push(it); return it; };
  const first = [{ ring: 0, item: put('twig', 90) }, { ring: 0, item: put('twig', 90) }, { ring: 0, item: put('twig', 90) }, { ring: 1, item: put('pebble', 90) }];
  const a = G.craft(s, 'staff1', first, []);
  assert2.ok(a.ok, a.why);
  const low = put('twig', 10);
  const b = G.craft(s, 'staff1', [...a.item.mix.placements, { ring: 0, item: low }], [], a.item.uid);
  assert2.ok(b.ok, b.why);
  assert2.equal(b.item.q, a.item.q, 'リビルドで品質は下がらない');
  assert2.ok(a.item.stats.atk > 0 && b.item.stats.atk >= a.item.stats.atk, '数値も下がらない');
  assert2.equal(b.item.stats.atk, Math.round(b.ev.effects.atk * A.qScale(b.item.q)), '数値は表示の品質で計算する');
  console.log('limit / rebuild OK');
}
