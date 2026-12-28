// tests/test80_battle_skills.mjs — 新しい戦いの心得「研いだ技」「鍛えた体」
// - 戦いの心得はこれまでなかった(util 系は調合・採取・SP・よろず屋だけ)。装備や仲間とは別に、ユノそのものが強くなる
// - atk: 攻撃+2 を3段(SP 50/150/300・第2/5/8章から・前の段が前提)。vit: 体力+40・防御+2 を2段(SP 60/200・第3/7章から・前の段が前提)
// - bonuses() に atk/def/hp を足し、heroStats() で装備の%加算の前に加える。素早さ・品質上限には触れない
// - セーブへの追加項目なし。自動プレイは心得を固定のリストでしか買わないため結果は変わらない(絞り込み自動プレイで diff 確認)
// node tests/test80_battle_skills.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { SKILLS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };

test('心得の定義: atk は3段・vit は2段で、術の組', () => {
  const a1 = SKILLS.find(k => k.id === 'atk1'), a2 = SKILLS.find(k => k.id === 'atk2'), a3 = SKILLS.find(k => k.id === 'atk3');
  const v1 = SKILLS.find(k => k.id === 'vit1'), v2 = SKILLS.find(k => k.id === 'vit2');
  assert.ok(a1 && a2 && a3 && v1 && v2);
  assert.equal(a1.name, '研いだ技');
  assert.equal(a1.cost, 50); assert.equal(a1.ch, 1); assert.equal(a1.req, null); assert.equal(a1.group, 'art');
  assert.deepEqual(a1.eff, { atk: 2 });
  assert.equal(a2.name, '研いだ技 2');
  assert.equal(a2.cost, 150); assert.equal(a2.ch, 4); assert.equal(a2.req, 'atk1');
  assert.equal(a3.name, '研いだ技 3');
  assert.equal(a3.cost, 300); assert.equal(a3.ch, 7); assert.equal(a3.req, 'atk2');
  assert.equal(v1.name, '鍛えた体');
  assert.equal(v1.cost, 60); assert.equal(v1.ch, 2); assert.equal(v1.req, null); assert.equal(v1.group, 'art');
  assert.deepEqual(v1.eff, { hp: 40, def: 2 });
  assert.equal(v2.name, '鍛えた体 2');
  assert.equal(v2.cost, 200); assert.equal(v2.ch, 6); assert.equal(v2.req, 'vit1');
  // 心得の総額は 12,511 + 500(atk) + 260(vit) = 13,271 SP だったが、バッチ94で仕上げの技(70 + 200)が増えて 13,541 SP になった(仕様変更への追従)
  assert.equal(SKILLS.reduce((a, k) => a + k.cost, 0), 13541);
});

test('bonuses は段ごとに atk・def・hp を足す。習得の門(章・前提・SP)は既存の learn の仕組みどおり', () => {
  const s = G.newGame();
  assert.deepEqual([G.bonuses(s).atk, G.bonuses(s).def, G.bonuses(s).hp], [0, 0, 0], 'はじめは戦いの心得なし');
  assert.equal(G.skillState(s, SKILLS.find(k => k.id === 'atk1')), 'locked', '第1章ではまだ取れない');
  assert.equal(G.learn(s, 'atk1'), false);
  s.chapter = 1; s.sp = 1000;
  assert.equal(G.skillState(s, SKILLS.find(k => k.id === 'atk1')), 'can');
  assert.equal(G.learn(s, 'atk1'), true);
  assert.equal(s.sp, 950, 'SP 50 を使う');
  assert.equal(G.bonuses(s).atk, 2);
  assert.equal(G.learn(s, 'atk1'), false, '二度取りはできない');
  // 前提なしでは atk2 は取れない
  const t = G.newGame(); t.chapter = 4; t.sp = 1000;
  assert.equal(G.skillState(t, SKILLS.find(k => k.id === 'atk2')), 'need');
  assert.equal(G.learn(t, 'atk2'), false);
  assert.equal(G.bonuses(t).atk, 0);
  // vit: 第3章から。SP が足りなければ取れない
  const u = G.newGame(); u.chapter = 2; u.sp = 59;
  assert.equal(G.skillState(u, SKILLS.find(k => k.id === 'vit1')), 'poor');
  assert.equal(G.learn(u, 'vit1'), false);
  u.sp = 1000;
  assert.equal(G.learn(u, 'vit1'), true);
  assert.equal(G.bonuses(u).hp, 40);
  assert.equal(G.bonuses(u).def, 2);
  // 全部取ると atk+6・体力+80・防御+4
  const v = G.newGame(); v.chapter = 7; v.sp = 10000;
  for (const id of ['atk1', 'atk2', 'atk3', 'vit1', 'vit2']) assert.equal(G.learn(v, id), true);
  assert.deepEqual([G.bonuses(v).atk, G.bonuses(v).def, G.bonuses(v).hp], [6, 4, 80]);
});

test('heroStats に反映される。素早さ・品質上限は変わらない', () => {
  const s = G.newGame(); // Lv1: 体力110・攻撃10・防御3・素早さ10
  assert.deepEqual([G.heroStats(s).maxhp, G.heroStats(s).atk, G.heroStats(s).def, G.heroStats(s).spd], [110, 10, 3, 10]);
  s.skills = ['atk1'];
  assert.deepEqual([G.heroStats(s).maxhp, G.heroStats(s).atk, G.heroStats(s).def, G.heroStats(s).spd], [110, 12, 3, 10]);
  s.skills = ['vit1'];
  assert.deepEqual([G.heroStats(s).maxhp, G.heroStats(s).atk, G.heroStats(s).def, G.heroStats(s).spd], [150, 10, 5, 10]);
  s.skills = ['atk1', 'atk2', 'atk3', 'vit1', 'vit2'];
  assert.deepEqual([G.heroStats(s).maxhp, G.heroStats(s).atk, G.heroStats(s).def, G.heroStats(s).spd], [190, 16, 7, 10]);
  assert.equal(G.capOf(s), 100, '品質上限は戦いの心得では上がらない');
  // レベルが上がっても加算は同じ(レベル分の土台にそのまま足す)
  const t = G.newGame(); t.lv = 10; t.skills = ['atk1', 'vit1'];
  assert.deepEqual([G.heroStats(t).maxhp, G.heroStats(t).atk, G.heroStats(t).def], [100 + 10 * 10 + 40, 9 + 10 + 2, 3 + 5 + 2]);
});

test('装備の%加算(atkP など)も心得込みの値に掛かる。p(装備の効き目)には心得は入らない', () => {
  const s = G.newGame();
  // 攻撃+10%の特性を持つ装備を付ける: 土台10 + 心得2 = 12 に 10% が掛かって 13(四捨五入)
  s.skills = ['atk1'];
  const it = { uid: 900, id: 'sunstaff', q: 100, traits: [], stats: {}, grants: { atkP: 10 } };
  s.inv.push(it); s.equip.weapon = 900;
  assert.equal(G.heroStats(s).atk, 13, '土台(10+2)×1.1=13.2 -> 13');
  assert.equal(G.heroStats(s).p.atkP, 10, 'p には装備の atkP だけが入る');
  assert.equal(G.heroStats(s).p.atk || 0, 0, 'p に心得の攻撃は入らない');
  // 心得なしなら土台10×1.1=11
  const t = G.newGame();
  t.inv.push({ uid: 901, id: 'sunstaff', q: 100, traits: [], stats: {}, grants: { atkP: 10 } });
  t.equip.weapon = 901;
  assert.equal(G.heroStats(t).atk, 11);
});

test('旧セーブ(戦いの心得を持たない)を読み直しても能力は従来どおり', () => {
  const s = G.newGame();
  const loaded = G.load(JSON.stringify(s));
  assert.deepEqual([G.bonuses(loaded).atk, G.bonuses(loaded).def, G.bonuses(loaded).hp], [0, 0, 0]);
  assert.deepEqual([G.heroStats(loaded).maxhp, G.heroStats(loaded).atk, G.heroStats(loaded).def], [110, 10, 3]);
  // 旧セーブにあとから心得を付けても読める(セーブ項目の追加なし)
  loaded.chapter = 1; loaded.sp = 1000;
  assert.equal(G.learn(loaded, 'atk1'), true);
  assert.equal(G.heroStats(loaded).atk, 12);
});

test('周回を始めても心得は初期化され、戦いの心得も持ち越さない', () => {
  const s = G.newGame(); s.chapter = 7; s.sp = 10000; s.ngp = 1;
  for (const id of ['atk1', 'atk2', 'atk3', 'vit1', 'vit2']) assert.equal(G.learn(s, id), true);
  assert.equal(G.heroStats(s).atk, 16);
  const s2 = G.startCycle(s);
  assert.deepEqual(s2.skills, [], '心得は周回で初期化される');
  assert.equal(G.heroStats(s2).atk, 10, '新しい周回では攻撃は土台だけ');
  assert.equal(G.heroStats(s2).maxhp, 110);
});

console.log(`test80_battle_skills: ${n} tests passed`);
