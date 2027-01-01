// 杖・服・採取道具の型(戦い方と集め方の違い)
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data.js';
import { startBattle, act } from '../src/battle.js';
import { WEAPON_TYPES, ARMOR_TYPES, TOOL_TYPES } from '../src/data/gear.js';

const byName = name => Object.keys(RECIPES).find(id => RECIPES[id].name === name);
const test = (name, fn) => { fn(); console.log('ok', name); };
function wear(names) {
  const s = G.newGame();
  let uid = 900;
  for (const [kind, name] of Object.entries(names)) {
    s.inv.push({ uid, id: byName(name), q: 100, traits: [], stats: kind === 'weapon' ? { atk: 90 } : {} });
    s.equip[kind] = uid++;
  }
  return s;
}
function fightWith(names, enemies = ['treant', 'treant']) {
  const b = startBattle(wear(names), enemies);
  b.cc = 5;
  for (const e of b.enemies) { e.def = 60; e.atk = 0; e.hp = e.maxhp = 900; e.weak = null; }
  return b;
}

test('すべての杖・服・道具に型がある', () => {
  const types = { weapon: WEAPON_TYPES, armor: ARMOR_TYPES, tool: TOOL_TYPES };
  for (const r of Object.values(RECIPES)) if (types[r.kind]) {
    assert.ok(types[r.kind][r.gtype], `${r.name}: 型 ${r.gtype}`);
    assert.ok(r.desc.startsWith('【'), r.desc);
  }
  for (const [kind, t] of Object.entries(types)) for (const k of Object.keys(t)) assert.ok(Object.values(RECIPES).some(r => r.kind === kind && r.gtype === k), `${kind}:${k} の品がない`);
});
test('刃は2回斬り、術杖は CC が1多い、槍は防御を無視して貫く', () => {
  const blade = fightWith({ weapon: '砂刃の杖' });
  assert.equal(act(blade, { type: 'attack' }, () => 0.5).filter(e => e.type === 'dmg').length, 2);
  const staff = fightWith({ weapon: '樫の星杖' });
  act(staff, { type: 'attack' }, () => 0.5);
  assert.equal(staff.cc, 8);
  const spear = fightWith({ weapon: '銛杖' });
  const dealt = act(spear, { type: 'skill' }, () => 0.5).filter(e => e.type === 'dmg');
  assert.deepEqual(dealt.map(e => e.to), [0, 1], '星くず突きがもう1体にも届く');
});
test('星くず突きは杖の属性になり、弱点を突ける', () => {
  const name = '樫の星杖', b = fightWith({ weapon: name }, ['treant']);
  b.enemies[0].weak = RECIPES[byName(name)].gelem;
  assert.ok(act(b, { type: 'skill' }, () => 0.5).some(e => e.type === 'dmg' && e.weak));
});
test('服の型: 法衣は開始CC、鎧は素早さが下がり、羽織はかわす', () => {
  assert.equal(startBattle(wear({ armor: '水晶の衣' }), ['treant']).cc, 5);
  assert.ok(G.heroStats(wear({ armor: '鎖編みの胴' })).spd < G.heroStats(G.newGame()).spd);
  const b = startBattle(wear({ armor: '天の羽衣' }), ['treant']);
  const seen = [];
  for (let i = 0; i < 4; i++) seen.push(...act(b, { type: 'guard' }, () => 0.01));
  assert.ok(seen.some(e => e.type === 'dodge'));
});
