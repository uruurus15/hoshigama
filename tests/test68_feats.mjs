// tests/test68_feats.mjs — バッチ68: 旅の功績
// 調合・採取・戦い・依頼の納品・よろず屋での買い物・複製の積み重ねを数え、
// 目標タブで SP のごほうびとして受け取れる。依頼の連鎖ではなく、既存の遊びの
// 積み重ねにごほうびを付けたもの。自動プレイは受け取り操作をしないため、
// 戦闘の手数や SP の流れは変わらない(数えは純粋な加算で、乱数を使わない)。
// node tests/test68_feats.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { autoPlace } from '../src/alchemy.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const rnd = () => 0.5;

test('功績は30件で、id は一意・目標と SP は正の数・進み具合は数値', () => {
  assert.equal(G.FEATS.length, 30);
  assert.equal(new Set(G.FEATS.map(f => f.id)).size, 30);
  for (const f of G.FEATS) {
    assert.ok(f.goal > 0 && f.sp > 0, f.id);
    assert.equal(typeof f.cur(G.newGame()), 'number', f.id);
  }
  // 全部受け取ると SP+3950。心得の総額 12,231 に対して一度きりのごほうび
  assert.equal(G.FEATS.reduce((a, f) => a + f.sp, 0), 3950);
});

test('調合・採取・勝利の回数を数える', () => {
  const s = G.newGame();
  assert.deepEqual(s.feats, {});
  for (const id of ['dew', 'sunleaf', 'redberry']) s.inv.push({ uid: s.uid++, id, q: 999, traits: [] });
  const a = autoPlace('neutral', G.ingredients(s), G.mixOpts(s));
  const r = G.craft(s, 'neutral', a.placements, a.traits);
  assert.ok(r.ok, r.why);
  assert.equal(s.feats.craft, 1, '調合1回');
  const got = G.gather(s, 'r0m0', 'bush', false, rnd);
  assert.ok(got.length > 0);
  assert.equal(s.feats.gather, got.length, '採った個数だけ数える');
  G.victory(s, ['puyo'], rnd);
  assert.equal(s.feats.wins, 1, '勝利1回');
  G.victory(s, ['puyo', 'moth'], rnd);
  assert.equal(s.feats.wins, 2, '敵の数ではなく戦いの回数で数える');
});

test('依頼の納品(固定・繰り返し)・よろず屋の買い物・複製の回数を数える', () => {
  const s = G.newGame();
  // 固定依頼 a1: ひだまり軟膏を2個、品質30以上
  s.inv.push({ uid: s.uid++, id: 'salve', q: 100, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'salve', q: 120, traits: [] });
  const d = G.deliver(s, 'a1');
  assert.ok(d.ok, d.why);
  assert.equal(s.feats.deliver, 1);
  // 繰り返し依頼: 第2章(ch 1)で旬の分類の品を納める
  s.chapter = 1;
  const rp = G.repeatRequests(s)[0];
  assert.ok(rp, '繰り返し依頼がない');
  for (let i = 0; i < rp.n; i++) s.inv.push({ uid: s.uid++, id: rp.item, q: rp.q, traits: [] });
  const dr = G.deliverRepeat(s, rp.id);
  assert.ok(dr.ok, dr.why);
  assert.equal(s.feats.deliver, 2, '固定と繰り返しで同じ数えを使う');
  // よろず屋: 露のしずく(第1章の品揃えにある)を買う
  const b = G.buyFromShop(s, 'dew');
  assert.ok(b.ok, b.why);
  assert.equal(s.feats.shop, 1);
  // 複製釜: ジェムを渡して複製する
  s.dupPot = true; s.gem = 100;
  const uid = s.inv.find(i => i.id === 'dew').uid;
  assert.ok(G.duplicate(s, uid));
  assert.equal(s.feats.dup, 1);
});

test('達成した功績だけ受け取れ、二度取りはできない', () => {
  const s = G.newGame();
  const sp0 = s.sp;
  assert.equal(G.claimFeat(s, 'craft10'), false, 'まだ調合していない');
  assert.equal(G.claimFeat(s, 'nope'), false, 'ない功績');
  s.feats.craft = 10;
  assert.equal(G.claimFeat(s, 'craft10'), true);
  assert.equal(s.sp, sp0 + 20);
  assert.equal(s.featClaim.craft10, true);
  assert.equal(G.claimFeat(s, 'craft10'), false, '二度取りはできない');
  assert.equal(s.sp, sp0 + 20, '二度取りで SP は増えない');
  s.feats.craft = 50;
  assert.equal(G.claimFeat(s, 'craft50'), true, '次の段階は別に受け取れる');
});

test('その場で計算する功績: 主・最高品質・絆・寄り道の主・周回', () => {
  const s = G.newGame();
  const cur = id => G.FEATS.find(f => f.id === id).cur(s);
  s.cleared = { boss0: true, boss1: true, boss2: true };
  assert.equal(cur('boss3'), 3);
  assert.equal(cur('boss6'), 3, 'まだ6体ではない');
  s.made = { neutral: 800 };
  assert.equal(cur('best800'), 800);
  assert.equal(cur('best999'), 800, 'まだ999ではない');
  s.bond = { golem: 12, homunculus: 8 };
  assert.equal(cur('bond20'), 20, '種類を合計する');
  s.eliteFirst = { e0: true, e1: true, e2: true, e3: true };
  assert.equal(cur('elite4'), 4);
  assert.equal(cur('elite8'), 4, 'まだ8体ではない');
  assert.equal(cur('cycle2'), 0, '1周目');
  s.ngp = 1;
  assert.equal(cur('cycle2'), 1, '2周目');
  assert.equal(cur('cycle3'), 1, 'まだ3周目ではない');
  assert.equal(G.claimFeat(s, 'cycle2'), true, '2周目を始めただけで受け取れる');
});

test('旧セーブ(功績なし)の読み込みで落ちず、受け取りもできる', () => {
  const s = G.newGame();
  delete s.feats; delete s.featClaim;
  const loaded = G.load(JSON.stringify(s));
  assert.ok(loaded, '旧セーブが読めない');
  assert.deepEqual(loaded.feats, {});
  assert.deepEqual(loaded.featClaim, {});
  loaded.feats.craft = 10;
  assert.equal(G.claimFeat(loaded, 'craft10'), true);
  // 数えがなくても、調合すればその場で数えが始まる
  for (const id of ['dew', 'sunleaf', 'redberry']) loaded.inv.push({ uid: loaded.uid++, id, q: 999, traits: [] });
  const a = autoPlace('neutral', G.ingredients(loaded), G.mixOpts(loaded));
  assert.ok(G.craft(loaded, 'neutral', a.placements, a.traits).ok);
  assert.equal(loaded.feats.craft, 11);
});

test('周回: 受け取り済みは引き継ぎ、回数の数えは数え直す', () => {
  const s = G.newGame();
  s.feats = { craft: 10, wins: 5 };
  s.featClaim = { craft10: true };
  const next = G.startCycle(s);
  assert.equal(next.featClaim.craft10, true, '受け取り済みは引き継ぐ');
  assert.equal(G.claimFeat(next, 'craft10'), false, '周回で二度取りはできない');
  assert.equal(next.feats.craft || 0, 0, '回数の数えは数え直す');
  assert.equal(next.ngp, 1);
});

console.log(`test68_feats: ${n}件 OK`);
