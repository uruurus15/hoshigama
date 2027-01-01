// 杖・服・採取道具の型(戦い方と集め方の違い)
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import * as DATA from '../src/data.js';
import { RECIPES } from '../src/data.js';
import { startBattle, act } from '../src/battle.js';
import { WEAPON_TYPES, ARMOR_TYPES, TOOL_TYPES, ARTS } from '../src/data/gear.js';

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

const { evaluate, makeItem } = await import('../src/alchemy.js');
test('型の持ち味の環が、どの杖にもある', () => {
  const want = { staff: ['skillUp', 'ccStart'], blade: ['critE', 'critDmg'], spear: ['critDmg', 'bossE'], hammer: ['brkE', 'brokenE'], baton: ['allyUp', 'allyHp'] };
  for (const r of Object.values(RECIPES)) if (r.kind === 'weapon') {
    assert.ok(r.rings.some(g => want[r.gtype].includes(g.k)), `${r.name}(${r.gtype}): ${r.rings.map(g => g.k)}`);
    if (r.gtype === 'spear') assert.ok(!r.rings.some(g => g.k === 'pierceE'), r.name);
  }
});
test('星くず突きの属性は、投入した素材で決まる', () => {
  const id = byName('樫の星杖'), mats = ['redberry', Object.keys(DATA.MATERIALS).find(k => Object.keys(DATA.MATERIALS[k].e).join() === 'ice')];
  const made = item => makeItem(id, [{ ring: 0, item: { uid: 1, id: item, q: 100, traits: [] } }]).elem;
  const { MATERIALS } = DATA;
  for (const m of mats) assert.equal(made(m), Object.keys(MATERIALS[m].e).sort((a, b) => MATERIALS[m].e[b] - MATERIALS[m].e[a])[0], m);
});
test('特殊な杖は奥義が使える。ほかの杖では使えない', () => {
  assert.equal(act(fightWith({ weapon: '樫の星杖' }), { type: 'art' }), null);
  for (const name of Object.keys(ARTS)) {
    const b = fightWith({ weapon: name });
    b.cc = 10;
    const events = act(b, { type: 'art' }, () => 0.5);
    assert.ok(events && events.length, name);
    assert.ok(b.cc <= 10 - ARTS[name].cost + 2, `${name}: CC ${b.cc}`);
    assert.ok(events.some(e => ['dmg', 'buff', 'ally'].includes(e.type)), name);
  }
});
