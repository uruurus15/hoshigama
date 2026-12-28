// tests/test71_bounty.mjs — バッチ71: 敵の討伐の報奨
// 同じ敵を3回倒すと SP+20・ジェム+1、10回倒すとさらに SP+60・ジェム+2がもらえる。
// 受け取りは図鑑の敵の一覧の詳細でする(自動プレイは受け取らない)。功績(FEATS)は戦いの
// 合計回数しか数えないので、敵ごとの回数へのごほうびは重ならない。主・寄り道の主も同じ規則。
// 受け取りの記録は周回で数え直す(foeWins と同じ扱い)。旧セーブは load() で補完する。
// node tests/test71_bounty.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { enemyDetail, foeBountyHtml, codexView } from '../src/codex.js';
import { CHAPTERS } from '../src/world.js';

// Node には document がないため、iconURL 用に canvas の代わりを置く(絵の中身は見ない)
const fakeCtx = new Proxy({}, { get: () => (...args) => fakeCtx, set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx, toDataURL: () => 'data:,' }) };

let n = 0;
const test = (name, fn) => { fn(); n++; };
const rnd = () => 0.5;
const wins = (s, id, k) => { for (let i = 0; i < k; i++) G.victory(s, [id], rnd); };

test('新しいゲームは報奨の受け取りが空で、分母は敵の数×段階数', () => {
  const s = G.newGame();
  assert.deepEqual(s.foeBounty, {});
  assert.equal(G.FOE_BOUNTY_TIERS.length, 2, '段階は2つ');
  assert.deepEqual(G.FOE_BOUNTY_TIERS, [{ wins: 3, sp: 20, gem: 1 }, { wins: 10, sp: 60, gem: 2 }]);
  assert.equal(G.foeBountyTotal(), G.foeTotal() * 2);
  assert.equal(G.foeBountyClaimedCount(s), 0);
  assert.equal(G.foeBountyNext(s, 'puyo').wins, 3);
  assert.equal(G.foeBountyReady(s, 'puyo'), false);
});

test('3回倒す前は受け取れず、SP・ジェムは変わらない', () => {
  const s = G.newGame();
  wins(s, 'puyo', 2);
  const sp = s.sp, gem = s.gem;
  assert.equal(G.claimFoeBounty(s, 'puyo'), false);
  assert.equal(s.sp, sp);
  assert.equal(s.gem, gem);
  assert.equal(G.foeBountyClaimed(s, 'puyo'), 0);
});

test('3回倒すと第1段階を受け取れる。同じ段階の二度目は受け取れない', () => {
  const s = G.newGame();
  wins(s, 'puyo', 3);
  assert.equal(G.foeBountyReady(s, 'puyo'), true);
  const sp = s.sp, gem = s.gem;
  const tier = G.claimFoeBounty(s, 'puyo');
  assert.deepEqual(tier, { wins: 3, sp: 20, gem: 1 });
  assert.equal(s.sp, sp + 20);
  assert.equal(s.gem, gem + 1);
  assert.equal(G.foeBountyClaimed(s, 'puyo'), 1);
  assert.equal(G.foeBountyNext(s, 'puyo').wins, 10);
  assert.equal(G.foeBountyReady(s, 'puyo'), false, '次は10回が要る');
  assert.equal(G.claimFoeBounty(s, 'puyo'), false);
});

test('10回倒すと第2段階を受け取れる。全部受け取ると次はない', () => {
  const s = G.newGame();
  wins(s, 'puyo', 10);
  const t1 = G.claimFoeBounty(s, 'puyo');
  assert.equal(t1.wins, 3, '1回目の受け取りは第1段階');
  const sp = s.sp, gem = s.gem;
  const t2 = G.claimFoeBounty(s, 'puyo');
  assert.deepEqual(t2, { wins: 10, sp: 60, gem: 2 });
  assert.equal(s.sp, sp + 60);
  assert.equal(s.gem, gem + 2);
  assert.equal(G.foeBountyClaimed(s, 'puyo'), 2);
  assert.equal(G.foeBountyNext(s, 'puyo'), null);
  assert.equal(G.foeBountyReady(s, 'puyo'), false);
  assert.equal(G.claimFoeBounty(s, 'puyo'), false);
});

test('知らない敵は受け取れない', () => {
  const s = G.newGame();
  wins(s, 'puyo', 10);
  assert.equal(G.claimFoeBounty(s, 'no-such-foe'), false);
  assert.equal(G.foeBountyNext(s, 'no-such-foe').wins, 3, 'next は段階を返すだけ');
});

test('主も同じ規則で受け取れる(再戦で3回倒す)', () => {
  const s = G.newGame();
  const boss = CHAPTERS[0].boss;
  wins(s, boss, 3);
  assert.equal(s.foeWins[boss], 3);
  const tier = G.claimFoeBounty(s, boss);
  assert.deepEqual(tier, { wins: 3, sp: 20, gem: 1 });
});

test('旧セーブ(foeBounty なし)の読み込みで落ちず、3回倒して受け取れる', () => {
  const s = G.newGame();
  delete s.foeBounty;
  const loaded = G.load(JSON.stringify(s));
  assert.ok(loaded, '旧セーブが読めない');
  assert.deepEqual(loaded.foeBounty, {});
  wins(loaded, 'puyo', 3);
  assert.deepEqual(G.claimFoeBounty(loaded, 'puyo'), { wins: 3, sp: 20, gem: 1 });
  // セーブして読み直しても受け取りは残る
  const again = G.load(JSON.stringify(loaded));
  assert.equal(again.foeBounty.puyo, 1);
  assert.equal(G.claimFoeBounty(again, 'puyo'), false, '同じ段階は二度もらえない');
});

test('周回では回数も受け取りも数え直す', () => {
  const s = G.newGame();
  s.foeSeen = { puyo: true };
  wins(s, 'puyo', 3);
  G.claimFoeBounty(s, 'puyo');
  assert.equal(s.foeBounty.puyo, 1);
  const next = G.startCycle(s);
  assert.deepEqual(next.foeWins, {}, '周回では数え直す');
  assert.deepEqual(next.foeBounty, {}, '受け取りも数え直す');
  assert.equal(next.foeSeen.puyo, true, '見た敵の記録自体は引き継ぐ');
  assert.equal(G.foeBountyClaimedCount(next), 0);
});

test('敵の詳細に報奨の行が出る(あと○回・受け取るボタン・全部受け取った)', () => {
  const s = G.newGame();
  s.foeSeen = { puyo: true };
  wins(s, 'puyo', 2);
  let html = enemyDetail(s, 'puyo');
  assert.ok(html.includes('あと1回倒すと SP+20・ジェム+1がもらえる'), `あと○回: ${html}`);
  assert.equal(html.includes('claimBounty'), false, 'まだ受け取れないのでボタンはない');
  wins(s, 'puyo', 1);
  html = enemyDetail(s, 'puyo');
  assert.ok(html.includes('data-act="claimBounty"'), '受け取れるのでボタンがある');
  assert.ok(html.includes('受け取る(SP+20・ジェム+1)'), 'ボタンの文言');
  G.claimFoeBounty(s, 'puyo');
  html = enemyDetail(s, 'puyo');
  assert.ok(html.includes('あと7回倒すと SP+60・ジェム+2がもらえる'), '次は第2段階');
  assert.ok(html.includes('1段階受け取り済み'), '受け取り済みの表示');
  wins(s, 'puyo', 7);
  G.claimFoeBounty(s, 'puyo');
  html = enemyDetail(s, 'puyo');
  assert.ok(html.includes('全部受け取った'), '全部受け取った表示');
  assert.equal(html.includes('claimBounty'), false, 'もうボタンはない');
});

test('敵の一覧に受け取れる報奨があると「報奨あり」と出る', () => {
  const s = G.newGame();
  s.foeSeen = { puyo: true, moth: true };
  wins(s, 'puyo', 3);
  const view = { tmode: 'enemy', ecat: 'seen', q: '' };
  const before = codexView(s, view).html;
  assert.ok(before.includes('報奨あり'), '受け取れる敵に札が出る');
  assert.equal(before.split('報奨あり').length - 1, 1, '受け取れるのはつゆぷよだけ');
  G.claimFoeBounty(s, 'puyo');
  const after = codexView(s, view).html;
  assert.equal(after.includes('報奨あり'), false, '受け取ったら札は消える');
});

test('受け取った段階の合計が数えられる', () => {
  const s = G.newGame();
  wins(s, 'puyo', 10);
  wins(s, 'moth', 3);
  G.claimFoeBounty(s, 'puyo');
  G.claimFoeBounty(s, 'puyo');
  G.claimFoeBounty(s, 'moth');
  assert.equal(G.foeBountyClaimedCount(s), 3);
});

console.log(`test71_bounty: ${n}件 OK`);
