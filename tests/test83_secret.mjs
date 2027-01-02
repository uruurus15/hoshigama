// 秘境: 妖精の里と灯りのない洞穴。品質の条件・深淵の道具・光の差す採取点・ひらめき・新しい品が作れること
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES, MATERIALS, SECRET_TRAITS } from '../src/data.js';
import { evaluate, autoPlace } from '../src/alchemy.js';
import { AREAS } from '../src/world.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const give = (s, id, q = 900, traits = []) => { const it = { uid: s.uid++, id, q, traits }; s.inv.push(it); return it; };
const rnd = () => 0.1;

test('呼び鈴とカンテラは、品質が足りないと働かない', () => {
  const s = G.newGame();
  give(s, 'fairybell', 299); give(s, 'starlantern', 499);
  assert.ok(!G.hasGood(s, 'fairybell') && !G.hasGood(s, 'starlantern'));
  give(s, 'fairybell', 300); give(s, 'starlantern', 500);
  assert.ok(G.hasGood(s, 'fairybell') && G.hasGood(s, 'starlantern'));
});
test('洞穴の鉱脈は、深淵の道具がないとほとんど採れない。調べると道具を思いつく', () => {
  const s = G.newGame();
  const a = G.gather(s, 'c0', 'rock', false, () => 0.9);
  assert.equal(a.length, 0); assert.ok(a.hard);
  assert.ok(['deepsickle', 'deeppick', 'deepnet'].every(id => s.recipes.includes(id)));
  const axe = give(s, 'x_none' in RECIPES ? 'x_none' : Object.keys(RECIPES).find(k => RECIPES[k].kind === 'tool' && RECIPES[k].tool === 'axe' && !RECIPES[k].deep));
  s.tools.axe = axe.uid;
  const b = G.gather(s, 'c1', 'rock', true, rnd);
  assert.ok(b.every(i => i.id === 'pebble'), 'ふつうの斧では深淵の素材は出ない');
});
test('光の差す採取点だけは、ふつうの道具でも深淵の素材が採れる。素手では採れない', () => {
  const s = G.newGame();
  assert.ok(G.gather(s, 'c1', 'rock', false, rnd, true).every(i => i.id === 'pebble'));
  s.tools.axe = give(s, Object.keys(RECIPES).find(k => RECIPES[k].kind === 'tool' && RECIPES[k].tool === 'axe' && !RECIPES[k].deep)).uid;
  const got = G.gather(s, 'c1', 'rock', true, rnd, true);
  assert.equal(got.length, 2); assert.ok(got.every(i => MATERIALS[i.id].secret === 'abyss'));
  assert.ok(got.every(i => i.q >= 620), '品質は終盤なみ');
});
test('深淵の道具なら、どの鉱脈からも採れる', () => {
  const s = G.newGame(); s.tools.axe = give(s, 'deeppick').uid;
  const got = G.gather(s, 'c0', 'tree', true, rnd);
  assert.ok(got.length >= 3 && got.every(i => i.id === 'ab_bone'));
});
test('深淵の素材を手に入れると、序盤でも専用の装備を思いつく(先回り)', () => {
  const s = G.newGame(); const got = G.note(s, [give(s, 'ab_crystal'), give(s, 'fa_dust')]);
  assert.ok(got.includes('abyssblade') && got.includes('fairypowder'));
});
test('秘境の素材は、店にも、ほかの地図の採取表にも出ない。専用の特性が付く', () => {
  const s = G.newGame(); s.chapter = 8;
  assert.ok(G.shopStock(s).every(x => MATERIALS[x.id]?.source !== 'secret'));
  for (const a of Object.values(AREAS)) if (!a.secret) for (const t of Object.values(a.nodes)) for (const l of Object.values(t)) assert.ok(l.every(m => MATERIALS[m].source !== 'secret'), a.id);
  assert.deepEqual(G.traitCands('fa_dew').slice(0, 2), SECRET_TRAITS.fairy);
  assert.deepEqual(G.traitCands('ab_ore').slice(0, 2), SECRET_TRAITS.abyss);
});
test('新しい品はどれも調合で完成し、呼び鈴とカンテラは条件の品質に届く', () => {
  const ids = Object.keys(RECIPES).filter(k => RECIPES[k].secret);
  assert.equal(ids.length, 13);
  for (const id of ids) {
    const s = G.newGame(); s.chapter = 8; s.skills = ['cap1', 'cap2', 'cap3', 'cap4', 'cap5', 'cap6', 'cap7', 'cap8', 'uses1', 'uses2', 'uses3', 'uses4']; s.recipes.push(id); s.inv = [];
    // 手持ちは、環が求める分類の品と、品そのもの
    for (const g of RECIPES[id].rings) {
      const pool = [...Object.keys(MATERIALS).filter(k => MATERIALS[k].cats.includes(g.need) && !MATERIALS[k].source && MATERIALS[k].tier <= 7), ...Object.keys(RECIPES).filter(k => RECIPES[k].kind === 'material' && RECIPES[k].cats.includes(g.need) && RECIPES[k].tier <= 7)];
      for (const m of MATERIALS[g.need] ? [g.need] : pool.sort((a, b) => ((MATERIALS[b] || RECIPES[b]).e[g.elem] || 0) - ((MATERIALS[a] || RECIPES[a]).e[g.elem] || 0)).slice(0, 2)) for (let i = 0; i < 3; i++) give(s, m, 700);
    }
    const a = autoPlace(id, G.ingredients(s), G.mixOpts(s)), ev = evaluate(id, a.placements, G.mixOpts(s, a.traits));
    assert.ok(ev.ready, id + ' が完成しない');
    if (RECIPES[id].need) assert.ok(ev.quality >= RECIPES[id].need, `${id} 品質 ${ev.quality} < ${RECIPES[id].need}`);
    const r = G.craft(s, id, a.placements, a.traits);
    assert.ok(r.ok, id + ' ' + r.why);
  }
});
console.log(n + ' tests OK');
