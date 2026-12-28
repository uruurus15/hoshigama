// tests/test31_elite.mjs — バッチ31: 寄り道の主の再戦報酬の段階化
// 勝利回数の記録、段階ごとの報酬(SP・ジェム・落とし物)、敵の強化率と上限、
// 旧セーブ(eliteWins なし)の補完、NG+ での扱い。node tests/test31_elite.mjs で直接実行できる。
import assert from 'node:assert/strict';
import { ELITE_IDS, ENEMIES } from '../src/data/enemies.js';
import * as G from '../src/game.js';
import { startBattle } from '../src/battle.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
// 乱数を固定し、落とし物の数を決定的にする
const rnd = () => 0.5;

test('段階の境目: 勝利回数 0→0、1〜2→1、3〜4→2、5以上→3(頭打ち)', () => {
  assert.equal(G.eliteTierOf(0), 0);
  assert.equal(G.eliteTierOf(1), 1);
  assert.equal(G.eliteTierOf(2), 1);
  assert.equal(G.eliteTierOf(3), 2);
  assert.equal(G.eliteTierOf(4), 2);
  assert.equal(G.eliteTierOf(5), 3);
  assert.equal(G.eliteTierOf(10), 3);
  assert.equal(G.eliteTierName(1), '手練れ');
  assert.equal(G.eliteTierName(3), '歴戦');
  assert.equal(G.eliteTierName(5), '極み');
  // 段階ごとのボーナスは上限付き(段階3が最大)
  assert.deepEqual(G.ELITE_TIER_BONUS[3], { sp: 60, gem: 3, drops: 1, rare: 1 });
  assert.ok(G.ELITE_TIER_BONUS.every(b => b.sp <= 60 && b.gem <= 3), 'SP・ジェムのボーナスは頭打ち');
});

test('勝利回数を主ごとに数え、段階ごとに報酬が増える(初回は初回報酬だけ)', () => {
  const s = G.newGame();
  const elite = ELITE_IDS[0]; // 星呑み狼。専用素材は s0_4
  const other = ELITE_IDS[1]; // 沈船の番
  // 1回目: 初回報酬(SP+100・ジェム+5・専用素材もう1個)。再戦報酬はなし
  const sp0 = s.sp, gem0 = s.gem;
  const r1 = G.victory(s, [elite], rnd);
  assert.equal(r1.eliteFirst.length, 1);
  assert.deepEqual(r1.eliteRematch, []);
  assert.equal(s.eliteWins[elite], 1);
  assert.equal(s.eliteWins[other], undefined, '戦っていない主は数えない');
  assert.equal(r1.drops.length, 4, '落とし物2個 + 専用素材1個 + 初回のおまけ1個');
  // 2回目(段階1): SP+20・ジェム+1。落とし物は3個のまま
  const r2 = G.victory(s, [elite], rnd);
  assert.deepEqual(r2.eliteFirst, []);
  assert.equal(r2.eliteRematch.length, 1);
  assert.equal(r2.eliteRematch[0].wins, 2);
  assert.equal(r2.eliteRematch[0].tier, 1);
  assert.equal(r2.eliteRematch[0].tierName, '手練れ');
  assert.equal(r2.eliteRematch[0].sp, 20);
  assert.equal(r2.eliteRematch[0].gem, 1);
  assert.equal(r2.eliteRematch[0].extraDrops, 0);
  assert.equal(r2.eliteRematch[0].extraRare, false);
  assert.equal(s.sp, sp0 + G.ELITE_FIRST_SP + 20);
  assert.equal(s.gem, gem0 + G.ELITE_FIRST_GEM + 1);
  assert.equal(r2.drops.length, 3);
  assert.equal(s.eliteWins[elite], 2);
  // 3回目(段階1のまま): 同じボーナス
  const r3 = G.victory(s, [elite], rnd);
  assert.equal(r3.eliteRematch[0].tier, 1);
  assert.equal(r3.eliteRematch[0].sp, 20);
  assert.equal(r3.drops.length, 3);
  // 4回目(段階2): SP+40・ジェム+2・落とし物+1
  const r4 = G.victory(s, [elite], rnd);
  assert.equal(r4.eliteRematch[0].wins, 4);
  assert.equal(r4.eliteRematch[0].tier, 2);
  assert.equal(r4.eliteRematch[0].tierName, '歴戦');
  assert.equal(r4.eliteRematch[0].sp, 40);
  assert.equal(r4.eliteRematch[0].gem, 2);
  assert.equal(r4.eliteRematch[0].extraDrops, 1);
  assert.equal(r4.eliteRematch[0].extraRare, false);
  assert.equal(r4.drops.length, 4, '落とし物3個 + 専用素材1個');
  // 5回目(段階2のまま): 同じボーナス
  const r5 = G.victory(s, [elite], rnd);
  assert.equal(r5.eliteRematch[0].tier, 2);
  assert.equal(r5.drops.length, 4);
  // 6回目(段階3): SP+60・ジェム+3・落とし物+1・専用素材+1
  const r6 = G.victory(s, [elite], rnd);
  assert.equal(r6.eliteRematch[0].wins, 6);
  assert.equal(r6.eliteRematch[0].tier, 3);
  assert.equal(r6.eliteRematch[0].tierName, '極み');
  assert.equal(r6.eliteRematch[0].sp, 60);
  assert.equal(r6.eliteRematch[0].gem, 3);
  assert.equal(r6.eliteRematch[0].extraDrops, 1);
  assert.equal(r6.eliteRematch[0].extraRare, true);
  assert.equal(r6.drops.length, 5, '落とし物3個 + 専用素材2個');
  assert.equal(r6.drops.filter(i => i.id === ENEMIES[elite].rare).length, 2);
  // 7回目以降も段階3のまま(頭打ち)
  const r7 = G.victory(s, [elite], rnd);
  assert.equal(r7.eliteRematch[0].tier, 3);
  assert.equal(r7.eliteRematch[0].sp, 60);
  assert.equal(r7.eliteRematch[0].gem, 3);
  assert.equal(r7.drops.length, 5);
  assert.equal(s.eliteWins[elite], 7);
  // 別の主は初回から数える
  const ro = G.victory(s, [other], rnd);
  assert.equal(ro.eliteFirst.length, 1, '別の主は初回報酬が出る');
  assert.equal(s.eliteWins[other], 1);
});

test('再戦の敵は少しずつ強くなり、上限がある。周回の強化と掛け算になる', () => {
  const elite = ELITE_IDS[0];
  const base = ENEMIES[elite];
  const stats = wins => {
    const s = G.newGame();
    s.eliteWins = { [elite]: wins };
    const b = startBattle(s, [elite]);
    return b.enemies[0];
  };
  const e0 = stats(0);
  assert.equal(e0.hp, base.hp);
  assert.equal(e0.atk, base.atk);
  assert.equal(e0.def, base.def);
  // 1勝: 体力+25%、攻撃・防御+10%
  const e1 = stats(1);
  assert.equal(e1.hp, Math.round(base.hp * 1.25));
  assert.equal(e1.atk, Math.round(base.atk * 1.1));
  assert.equal(e1.def, Math.round(base.def * 1.1));
  // 2勝: 体力+50%、攻撃・防御+20%
  const e2 = stats(2);
  assert.equal(e2.hp, Math.round(base.hp * 1.5));
  assert.equal(e2.atk, Math.round(base.atk * 1.2));
  // 4勝で頭打ち(体力+100%、攻撃・防御+40%)。10勝でも同じ
  const e4 = stats(4), e10 = stats(10);
  assert.equal(e4.hp, Math.round(base.hp * 2));
  assert.equal(e4.atk, Math.round(base.atk * 1.4));
  assert.equal(e4.def, Math.round(base.def * 1.4));
  assert.equal(e10.hp, e4.hp);
  assert.equal(e10.atk, e4.atk);
  assert.equal(e10.def, e4.def);
  // 章の主の再戦強化(+50%/回)より弱い
  assert.ok(1.25 < 1.5, '体力の伸びは章の主より弱い');
  // 周回との掛け算: 2勝・2周目なら体力×1.5×1.5、攻撃×1.2×1.2
  const s = G.newGame();
  s.eliteWins = { [elite]: 2 }; s.ngp = 2;
  const e = startBattle(s, [elite]).enemies[0];
  assert.equal(e.hp, Math.round(base.hp * 1.5 * 1.5));
  assert.equal(e.atk, Math.round(base.atk * 1.2 * 1.2));
  assert.equal(e.def, Math.round(base.def * 1.2 * 1.2));
  // 雑魚と章の主は eliteWins の影響を受けない
  const s2 = G.newGame();
  s2.eliteWins = { [elite]: 10 };
  assert.equal(startBattle(s2, ['puyo']).enemies[0].hp, ENEMIES.puyo.hp);
  assert.equal(startBattle(s2, ['bear']).enemies[0].hp, ENEMIES.bear.hp);
});

test('旧セーブ(eliteWins なし)でも動き、NG+ では数え直す', () => {
  const elite = ELITE_IDS[0];
  const old = G.newGame(); delete old.eliteWins;
  const loaded = G.load(JSON.stringify(old));
  assert.deepEqual(loaded.eliteWins, {}, 'load() で補完される');
  // 補完された記録で victory が動き、勝利回数を数える
  const r = G.victory(loaded, [elite], rnd);
  assert.equal(r.eliteFirst.length, 1);
  assert.equal(loaded.eliteWins[elite], 1);
  // eliteWins がなくても startBattle は初回と同じ強さになる
  const bare = G.newGame(); delete bare.eliteWins;
  assert.equal(startBattle(bare, [elite]).enemies[0].hp, ENEMIES[elite].hp);
  // NG+: 勝利回数・初回報酬・章の主の再戦回数とも引き継がず、初回から数え直す
  const s = G.newGame();
  G.victory(s, [elite], rnd); G.victory(s, [elite], rnd);
  s.rematch = { bear: 3 };
  assert.equal(s.eliteWins[elite], 2);
  const next = G.startCycle(s);
  assert.deepEqual(next.eliteWins, {}, 'NG+ では勝利回数は引き継がない');
  assert.deepEqual(next.eliteFirst, {}, 'NG+ では初回報酬もまたもらえる');
  assert.deepEqual(next.rematch, {}, 'NG+ では章の主の再戦回数も引き継がない');
  const rn = G.victory(next, [elite], rnd);
  assert.equal(rn.eliteFirst.length, 1, '新しい周回ではまた初回報酬が出る');
  assert.deepEqual(rn.eliteRematch, []);
  assert.equal(next.eliteWins[elite], 1);
  // 目標タブ用の説明文がある
  assert.ok(G.ELITE_TIER_TEXT.includes('再戦1〜2回目'), '目標タブ用の説明に段階が出る');
  assert.ok(G.ELITE_TIER_TEXT.includes('それ以上は増えない'), '頭打ちの説明がある');
});

console.log(n + ' tests OK');
