// test81_order — 行動順の予測が、実際の手番と合うか
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { startBattle, act, turnOrder, actionCost } from '../src/battle.js';
import { ENEMIES } from '../src/data.js';

const ids = Object.keys(ENEMIES);
const normal = ids.filter(id => !ENEMIES[id].boss && !ENEMIES[id].elite), boss = ids.find(id => ENEMIES[id].boss);
// 確率のことが起きない乱数(敵の状態異常も、凍結もかからない)
const calm = () => 0.999;
let checked = 0;
for (const foes of [[normal[0]], [normal[1], normal[2], normal[1]], [boss], [normal[10], normal[20]]]) for (const type of ['attack', 'guard']) {
  const s = G.newGame(); s.lv = 40; s.hp = G.heroStats(s).maxhp;
  const b = startBattle(s, foes);
  for (const e of b.enemies) { e.hp = e.maxhp = 1e7; e.brMax = 1e9; }
  for (let round = 0; round < 12 && !b.over; round++) {
    b.hero.hp = b.hero.maxhp; b.hero.st = {};
    const a = { type, target: b.enemies[0].key };
    const predicted = turnOrder(b, a, 40), upto = predicted.findIndex(u => u.next);
    assert.ok(upto > 0, 'ユノの次の番がある');
    const before = Object.fromEntries(b.enemies.map(e => [e.key, e.turns]));
    act(b, a, calm);
    for (const e of b.enemies) assert.equal(e.turns - before[e.key], predicted.slice(1, upto).filter(u => u.key === e.key).length, `${foes} ${type} ${round}回目: 敵${e.key}の手番の数`);
    checked++;
  }
}
{ // 守ると、次の番が早く来る
  const b = startBattle(G.newGame(), [normal[0], normal[1]]);
  const pos = a => turnOrder(b, a, 30).findIndex(u => u.next);
  assert.ok(pos({ type: 'guard' }) <= pos({ type: 'attack' }));
  assert.equal(actionCost(b, { type: 'guard' }), 0.7);
}
{ // 主の大技は3回目の番に出る
  const b = startBattle(G.newGame(), [boss]);
  const turns = turnOrder(b, null, 40).filter(u => u.side === 'enemy');
  assert.deepEqual(turns.slice(0, 6).map(u => u.big), [false, false, true, false, false, true]);
}
console.log(`行動順 OK(${checked}手を照合)`);
