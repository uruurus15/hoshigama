// tests/test69_foes.mjs — バッチ69: 敵の討伐回数の記録と図鑑表示
// 戦闘の勝利で、倒した敵ごとに回数を数える(s.foeWins)。図鑑の敵の一覧では、
// 見た敵の詳細に「倒した回数 n回」と出す。まだの敵には出さない(詳細自体が ???)。
// 周回では数え直す(寄り道の主の勝利回数と同じ扱い)。旧セーブは load() で補完する。
// node tests/test69_foes.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { enemyDetail } from '../src/codex.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const rnd = () => 0.5;

test('勝利で倒した敵ごとに回数を数える', () => {
  const s = G.newGame();
  assert.deepEqual(s.foeWins, {});
  G.victory(s, ['puyo'], rnd);
  assert.equal(s.foeWins.puyo, 1);
  assert.equal(s.foeWins.moth, undefined, '戦っていない敵は数えない');
  G.victory(s, ['puyo', 'moth'], rnd);
  assert.equal(s.foeWins.puyo, 2);
  assert.equal(s.foeWins.moth, 1, '1戦で倒した敵はそれぞれ1回ずつ');
  G.victory(s, ['puyo', 'puyo'], rnd);
  assert.equal(s.foeWins.puyo, 4, '同じ敵が2体出た戦いは2回数える');
});

test('図鑑の敵の詳細に倒した回数が出る', () => {
  const s = G.newGame();
  s.foeSeen = { puyo: true };
  s.seen = { dew: true, puyojelly: true };
  G.victory(s, ['puyo'], rnd);
  G.victory(s, ['puyo'], rnd);
  const html = enemyDetail(s, 'puyo');
  assert.ok(html.includes('つゆぷよ'), '名前が出る');
  assert.ok(html.includes('弱点:雷'), '弱点が出る');
  assert.ok(html.includes('倒した回数'), '倒した回数の行がある');
  assert.ok(html.includes('2回'), '回数が2回と出る');
});

test('旧セーブ(foeWins なし)の読み込みで落ちず、勝利から数えが始まる', () => {
  const s = G.newGame();
  delete s.foeWins;
  const loaded = G.load(JSON.stringify(s));
  assert.ok(loaded, '旧セーブが読めない');
  assert.deepEqual(loaded.foeWins, {});
  G.victory(loaded, ['puyo'], rnd);
  assert.equal(loaded.foeWins.puyo, 1);
  // セーブして読み直しても回数は残る
  const again = G.load(JSON.stringify(loaded));
  assert.equal(again.foeWins.puyo, 1);
});

test('周回では討伐回数を数え直す', () => {
  const s = G.newGame();
  s.foeSeen = { puyo: true };
  G.victory(s, ['puyo'], rnd);
  assert.equal(s.foeWins.puyo, 1);
  const next = G.startCycle(s);
  assert.deepEqual(next.foeWins, {}, '周回では数え直す');
  assert.equal(next.foeSeen.puyo, true, '見た敵の記録自体は引き継ぐ');
});

console.log(`test69_foes: ${n}件 OK`);
