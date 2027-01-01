// バッチ59: 品質の継承を強める(最高の素材をもう1個分数える)。
// - 従来は品質がほぼ平均そのもので、1個だけ高品質の素材を使ってもほかの低品質の
//   素材に薄められていた。実測: 6個投入で1個だけq900にしても+133(品質差800の16.6%)。
// - 改善: 平均に、環に入れた品のうち最も品質の高いものをもう半個分数える。
//   上乗せ分は bestBonus として内訳に分け、avg は従来どおり平均そのものを残す。
//   実測: 同じ条件で+181(22.6%)に上がり、全員が同じ品質なら上乗せは0で変わらない。
//   はじめはもう1個分(上乗せ96・+229)にしたが、中間素材の品質が上がって装備や
//   仲間の品質まで上がり、seed 2・1周目・章6の主が5手で倒れて手数バンドの下限6を
//   割ったため、半個分に弱めた。
// - 章の品質上限(cap)と大成功(cut>=30)の仕組みは変えない。raw に bestBonus が
//   足されるだけなので、上限をあふれた分だけ大成功の判定に回る。
import assert from 'node:assert/strict';
import { evaluate, fits } from '../src/alchemy.js';
import { gauge } from '../src/mixview.js';
import { MATERIALS, RECIPES } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const opts = { cap: 999, chapter: 8 };
// 各環に合う採取素材を1個ずつ選ぶ
const base = (recipeId, q) => RECIPES[recipeId].rings.map((r, i) => {
  const id = Object.keys(MATERIALS).find(id => fits(r, id));
  return { ring: i, item: { uid: 'u' + i, id, q, traits: [] } };
});
const oneHigh = (recipeId, q) => base(recipeId, 100).map((p, i) => i === 0 ? { ...p, item: { ...p.item, q } } : p);

test('全員が同じ品質なら、上乗せは0で品質は平均のまま', () => {
  const a = evaluate('salve', base('salve', 100), opts);
  assert.equal(a.avg, 100);
  assert.equal(a.best, 100);
  assert.equal(a.bestBonus, 0);
  assert.equal(a.quality, 100);
  const b = evaluate('salve', base('salve', 900), opts);
  assert.equal(b.best, 900);
  assert.equal(b.bestBonus, 0);
  assert.equal(b.quality, 900);
});

test('1個だけq900(6個投入): 平均233に最高の上乗せ48が付き、品質281になる', () => {
  const ev = evaluate('salve', oneHigh('salve', 900), opts);
  assert.equal(ev.avg, 233);
  assert.equal(ev.best, 900);
  assert.equal(ev.bestBonus, 48);
  assert.equal(ev.quality, 281);
  // 改善前は233だった(品質差800の16.6%)。改善後は+181(22.6%)が反映される。
  assert.ok(ev.quality - 100 >= 150, '1個の高品質素材の寄与が150以上になること: ' + ev.quality);
});

test('1個だけq500(6個投入): 平均167に上乗せ24が付き、品質191になる', () => {
  const ev = evaluate('salve', oneHigh('salve', 500), opts);
  assert.equal(ev.avg, 167);
  assert.equal(ev.best, 500);
  assert.equal(ev.bestBonus, 24);
  assert.equal(ev.quality, 191);
});

test('5個投入の物語の品: 1個だけq900で品質339になる(平均260+上乗せ53+環26)', () => {
  const ev = evaluate('plank', oneHigh('plank', 900), opts);
  assert.equal(ev.avg, 260);
  assert.equal(ev.bestBonus, 53);
  assert.equal(ev.ringQual, 26);
  assert.equal(ev.quality, 339);
});

test('中間素材: 1個だけq900で品質339になる(平均260+上乗せ53+環26)', () => {
  const ev = evaluate('neutral', oneHigh('neutral', 900), opts);
  assert.equal(ev.avg, 260);
  assert.equal(ev.bestBonus, 53);
  assert.equal(ev.ringQual, 26);
  assert.equal(ev.quality, 339);
});

test('高品質の品を2個に増やすと品質はさらに上がるが、上乗せは1個のときより小さくなる', () => {
  const two = base('salve', 100).map((p, i) => i < 2 ? { ...p, item: { ...p.item, q: 900 } } : p);
  const ev = evaluate('salve', two, opts);
  assert.equal(ev.avg, 367);
  assert.equal(ev.bestBonus, 38);
  assert.equal(ev.quality, 405);
  assert.ok(ev.bestBonus < 48, '最高の品が増えても上乗せは重ならないこと');
});

test('何も入れていないときは、最高も上乗せも0で品質0', () => {
  const ev = evaluate('salve', [], opts);
  assert.equal(ev.avg, 0);
  assert.equal(ev.best, 0);
  assert.equal(ev.bestBonus, 0);
  assert.equal(ev.quality, 0);
});

test('素材の平均の1.2倍までは心得の上限を超えて作れる。大成功は心得の上限からのあふれで見る', () => {
  const ev = evaluate('salve', oneHigh('salve', 900), { cap: 200, chapter: 8 });
  assert.equal(ev.raw, 281);
  assert.equal(ev.cap, Math.max(200, Math.floor(ev.avg * 1.2)));
  assert.equal(ev.quality, Math.min(ev.cap, 281));
  assert.equal(ev.cut, 281 - ev.quality);
  assert.equal(ev.great, true);
});

test('上限をあふれない範囲では大成功にならない(上限400でraw281)', () => {
  const ev = evaluate('salve', oneHigh('salve', 900), { cap: 400, chapter: 8 });
  assert.equal(ev.quality, 281);
  assert.equal(ev.cut, 0);
  assert.equal(ev.great, false);
});

test('品質の目盛り(gauge)に、最高の上乗せの区切りが出る', () => {
  const g = gauge(evaluate('salve', oneHigh('salve', 900), opts));
  // 平均233/上限999→23.3%、最高+48→4.8%。区切りの順は平均・最高・環・特性。
  assert.match(g, /class="avg" style="width:23\.\d+%"/);
  assert.match(g, /class="best" style="width:4\.\d+%"/);
  assert.match(g, /class="rq" style="width:0%"/);
  assert.match(g, /class="tq" style="width:0%"/);
  const plain = gauge(evaluate('salve', base('salve', 100), opts));
  assert.match(plain, /class="best" style="width:0%"/, '上乗せが0のときは最高の区切りが出ないこと');
});

console.log(n + ' tests OK');
