// battle.js — タイムライン式の戦闘(画面に依存しない)。道具は使っても減らず、CC(結晶)を払って使う。
import { ENEMIES, RECIPES, TRAITS, traitEff, lvOf } from './data.js';
import { WEAPON_TYPES } from './data/gear.js';
import { heroStats, find, pouchSize, allyStats, bondLevel } from './game.js';

export const CC_MAX = 10;
export const SKILL_COST = 3;
export const STATUS_NAME = { burn: 'やけど', poison: '毒', freeze: '凍結', para: 'しびれ', sleep: '眠り' };
const ELEM_KEY = { fire: 'Fire', ice: 'Ice', bolt: 'Bolt', wind: 'Wind' };

export function startBattle(s, ids) {
  const hero = heroStats(s), p = hero.p;
  const allies = s.party.filter(Boolean).map(uid => allyStats(s, uid, p)).filter(Boolean)
    .map((a, i) => ({ ...a, key: 'a' + i, hp: a.maxhp, t: 100 / a.spd * 0.6 + i * 0.2, turns: 0 }));
  // 絆レベル5の特典(戦闘の始まりに働くもの)。守りは開幕に障壁、回復は一度だけの復活
  const guard5 = allies.filter(a => a.role === 'guard' && bondLevel(s, a.id) >= 5);
  const openingBarrier = guard5.length ? Math.max(...guard5.map(a => Math.round(a.def * 1.6 + a.maxhp * 0.06))) : 0;
  const openingRevive = allies.some(a => a.role === 'nurse' && bondLevel(s, a.id) >= 5) ? 30 : 0;
  return {
    allies,
    hero: { ...hero, hp: Math.max(1, Math.min(hero.maxhp, s.hp)), t: 100 / hero.spd * 0.5, guard: false, regen: 0, regenN: 0,
      st: {}, barrier: openingBarrier, atkUp: 0, atkN: 0, defUp: 0, defN: 0, critUp: 0, critN: 0, shield: 0, revive: openingRevive, echo: 0, counter: 0, counterN: 0 },
    enemies: ids.map((id, i) => {
      const e = ENEMIES[id];
      // 再戦の主は、勝った回数だけ強くなる(体力+50%/回、攻撃+25%/回、防御+20%/回)
      // 寄り道の主も再戦で少し強くなる(体力+25%/回、攻撃・防御+10%/回)。章の主より弱めで、
      // 勝利回数が4回で頭打ち(+100%/+40%)にし、素材集め(farming)が重くなりすぎないようにする
      // 周回も同じだけ強くする(体力+25%/周回、攻撃・防御+10%/回)。再戦とは掛け算で重なる。初回(ngp=0)は変わらない
      const n = e.boss ? (s.rematch?.[id] || 0) : 0, en = e.elite ? Math.min(s.eliteWins?.[id] || 0, 4) : 0, ngp = s.ngp || 0;
      const hp = Math.round(e.hp * (1 + 0.5 * n) * (1 + 0.25 * en) * (1 + 0.25 * ngp));
      return { key: i, id, ...e, hp, atk: Math.round(e.atk * (1 + 0.25 * n) * (1 + 0.1 * en) * (1 + 0.1 * ngp)), def: Math.round(e.def * (1 + 0.2 * n) * (1 + 0.1 * en) * (1 + 0.1 * ngp)), maxhp: hp, br: 0, brMax: Math.round(hp * 0.3) + 20, broken: false, t: 100 / e.spd + i * 0.3, turns: 0, st: {}, weaken: 0, sunder: 0 };
    }),
    cc: Math.min(CC_MAX, 3 + (p.ccStart || 0) + allies.reduce((n, a) => n + (a.p.ccStart || 0), 0)), turns: 0, over: null,
    pouch: s.pouch.slice(0, pouchSize(s)).map(uid => (uid ? find(s, uid) : null)),
  };
}

const alive = b => b.enemies.filter(e => e.hp > 0);
export const standing = b => b.allies.filter(a => a.hp > 0);
function healAlly(a, v, events) {
  const n = Math.min(a.maxhp - a.hp, Math.round(v));
  if (n > 0) { a.hp += n; events.push({ type: 'aheal', who: a.key, value: n }); }
}
const vary = rnd => 0.92 + rnd() * 0.16;
export const itemCost = (b, it) => Math.max(1, RECIPES[it.id].cost - (b.hero.p.costDown || 0));

/** 敵に傷を入れる。o: {elem, brk, crit, pierceDone, weakUp} */
function hit(b, e, amount, events, o = {}) {
  const weak = !!o.elem && e.weak === o.elem;
  let mul = (weak ? 1.5 + (o.weakUp || 0) / 100 : 1) * (e.broken ? (e.brokenMul || 1.5) : 1);
  if (o.crit) mul *= 1.6 + (o.critDmg || 0) / 100;
  let dmg = Math.max(1, Math.round(amount * mul));
  // 主への一撃は体力の2割まで。弱点・崩れ・会心が重なった一撃(陽鏡で約8500)が主の体力の
  // 3分の1超を削り、手数が運任せに4手まで縮んでいたため。道中の敵には掛けない
  if (e.boss) dmg = Math.min(dmg, Math.max(1, Math.round(e.maxhp * 0.2)));
  e.hp = Math.max(0, e.hp - dmg);
  if (e.st.sleep) delete e.st.sleep;
  events.push({ type: 'dmg', to: e.key, value: dmg, weak, crit: !!o.crit });
  if (!e.broken && e.hp > 0) {
    // 崩しゲージは与えた傷の4割(弱点なら8割)溜まる。弱点でない道具(陽鏡は火で、砂の王の弱点は氷)だと
    // 27手のあいだ一度も崩れず、崩れ特効(brokenDmg 112)が一度も働かない主がいたため、溜まりを増やした
    e.br += Math.round(dmg * (weak ? 0.8 : 0.4)) + (o.brk || 0);
    if (e.br >= (e.brNeed || e.brMax)) { e.broken = true; e.br = 0; if (e.boss) e.brNeed = (e.brNeed || e.brMax) * 2; e.t += 100 / e.spd; events.push({ type: 'break', to: e.key }); }
  }
  if (e.hp === 0) events.push({ type: 'down', to: e.key });
  return dmg;
}
const defOfEnemy = (e, pierce = 0) => e.def * (1 - e.sunder / 100) * (1 - Math.min(100, pierce) / 100);

function heal(b, v, events) {
  const h = b.hero, n = Math.min(h.maxhp - h.hp, Math.round(v));
  if (n <= 0) return;
  h.hp += n; events.push({ type: 'heal', value: n });
}
const inflict = (e, st, value, events) => { e.st[st] = value; events.push({ type: 'status', to: e.key, st }); };

function checkEnd(b, events) {
  const h = b.hero;
  if (h.hp <= 0 && h.revive) { h.hp = Math.round(h.maxhp * h.revive / 100); h.revive = 0; events.push({ type: 'revive', value: h.hp }); }
  if (!alive(b).length) b.over = 'win';
  else if (h.hp <= 0) b.over = 'lose';
}

/** action: {type:'attack'|'skill'|'guard'|'item'|'run', target, slot} */
export function canAct(b, a) {
  if (b.over) return false;
  if (a.type === 'skill') return b.cc >= SKILL_COST;
  if (a.type === 'art') return !!b.hero.art && b.cc >= b.hero.art.cost;
  if (a.type === 'item') { const it = b.pouch[a.slot]; return !!it && b.cc >= itemCost(b, it); }
  if (a.type === 'run') return !b.enemies.some(e => e.boss);
  return true;
}

function useItem(b, it, target, events, rnd) {
  const rec = RECIPES[it.id], x = it.stats || {}, h = b.hero, p = h.p;
  const tr = {}; for (const t of it.traits) for (const [k, v] of Object.entries(traitEff(t, lvOf(it, t)))) tr[k] = (tr[k] || 0) + v;
  const sum = k => (p[k] || 0) + (tr[k] || 0);
  // 装備の特性による道具の威力の伸びは+50%まで。itemUp・属性の伸びは装備の出目で大きくばらつき、
  // そのまま掛け算すると同じ道具でも一撃が数倍違い、主との戦いの手数がシードで5倍に振れたため。
  // 上限で出目の差を圧縮し、どの装備でも道具の底上げが同じくらいになる。echo(次の道具を強める)は別枠。
  const traitUp = Math.min(50, sum('itemUp') + (rec.elem ? sum('up' + ELEM_KEY[rec.elem]) : 0));
  const power = 1 + (traitUp + h.echo) / 100;
  const mend = 1 + (sum('healUp') + h.echo) / 100;
  if (x.dmg || x.burn || x.poison) h.echo = 0;
  const targets = rec.target === 'all' ? alive(b) : rec.target === 'one' ? [target] : [];
  let dealt = 0;
  for (const e of targets) {
    if (x.sunder) { e.sunder = Math.max(e.sunder, x.sunder); }
    if (x.weaken) e.weaken = Math.max(e.weaken, x.weaken);
    if (x.dmg) {
      let amount = x.dmg * power;
      if (x.execute && e.hp < e.maxhp * 0.4) amount *= 1 + x.execute / 100;
      if (e.boss) amount *= 1 + ((x.bossDmg || 0) + sum('bossE')) / 100;
      if (e.broken) amount *= 1 + ((x.brokenDmg || 0) + sum('brokenE')) / 100;
      const times = 1 + (x.multi || 0);
      for (let i = 0; i < times && e.hp > 0; i++) {
        const crit = rnd() * 100 < (x.crit || 0) + sum('critE') + h.critUp;
        dealt += hit(b, e, Math.max(amount * 0.1, (amount * (i ? 0.5 : 1) - defOfEnemy(e, x.pierce) * 0.35)) * vary(rnd), events, { elem: rec.elem, crit, critDmg: sum('critDmg'), weakUp: x.weakDmg, brk: i ? 0 : Math.round(e.brMax * (x.brk || 0) / 100) });
      }
    } else if (x.brk && e.hp > 0) { e.br += Math.round(e.brMax * x.brk / 100); }
    if (e.hp <= 0) continue;
    if (x.burn) inflict(e, 'burn', { n: 3, v: Math.round(x.burn * power) }, events);
    if (x.poison) inflict(e, 'poison', { n: 5, v: Math.round(x.poison * power) }, events);
    const resist = e.boss ? 0.5 : 1;
    for (const k of ['freeze', 'para', 'sleep']) if (x[k] && rnd() * 100 < x[k] * resist) inflict(e, k, { n: 1 }, events);
    if (x.slow) e.t += (100 / e.spd) * 0.35 * x.slow;
    if (x.push) e.t += (100 / e.spd) * (x.push / 100) * resist;
  }
  if (x.drain) heal(b, dealt * x.drain / 100, events);
  if (x.cure) { h.st = {}; events.push({ type: 'cure' }); }
  if (x.heal) heal(b, x.heal * mend, events);
  if (x.healPct) heal(b, h.maxhp * x.healPct / 100 * mend, events);
  // 回復の道具は仲間にも少し届く
  if (x.heal || x.healPct) for (const a of standing(b)) healAlly(a, (x.heal || 0) * 0.6 * mend + a.maxhp * (x.healPct || 0) / 100, events);
  if (x.regen) { h.regen = Math.round(x.regen * mend); h.regenN = 3; }
  if (x.guardS) h.shield = x.guardS + 1;
  if (x.barrier) h.barrier = Math.max(h.barrier, Math.round(x.barrier * mend));
  if (x.atkUp) { h.atkUp = x.atkUp; h.atkN = 4; }
  if (x.defUp) { h.defUp = x.defUp; h.defN = 4; }
  if (x.critUp) { h.critUp = x.critUp; h.critN = 4; }
  if (x.ccGain) b.cc = Math.min(CC_MAX, b.cc + x.ccGain);
  if (x.revive) h.revive = x.revive;
  if (x.echo) h.echo = x.echo;
  if (x.counter) { h.counter = x.counter; h.counterN = 3; }
  if (rec.target === 'ally') events.push({ type: 'buff' });
}

/** この行動のあと、ユノの次の番が来るまでの長さ(1 = ふつう) */
export function actionCost(b, a) {
  const h = b.hero;
  if (a?.type === 'guard') return 0.7;
  if (a?.type === 'item') { const x = b.pouch[a.slot]?.stats; return x?.haste ? Math.max(0.2, 1 - 0.35 * x.haste) : 1; }
  if (h.wtype === 'hammer' && (a?.type === 'attack' || a?.type === 'skill')) return 1.15;
  return 1;
}

/** 行動順の予測。a = 選んでいる行動(省くと、ふつうの行動をしたとして並べる)。
    先頭はいまのユノ。{key, side:'hero'|'ally'|'enemy', next: ユノの次の番, big: 主の大技, stop: 動けない理由, delayed: この行動で遅れる} を n 個。
    確率で起きること(凍結・崩し・しびれ)は入れない。必ず起きる遅らせ(道具の鈍足・押し戻し、銛の奥義)は入れる */
export function turnOrder(b, a = null, n = 10) {
  const h = b.hero, order = [{ key: 'hero', side: 'hero' }];
  if (b.over) return order;
  const foes = alive(b).map(e => ({ e, key: e.key, t: e.t, turns: e.turns, broken: e.broken, hold: Object.fromEntries(['freeze', 'para', 'sleep'].filter(k => e.st[k]).map(k => [k, e.st[k].n])) }));
  const mates = standing(b).map(m => ({ key: m.key, t: m.t, step: 100 / m.spd }));
  if (a) {
    const target = b.enemies.find(e => e.key === a.target && e.hp > 0) || alive(b)[0];
    const rec = a.type === 'item' && b.pouch[a.slot] ? RECIPES[b.pouch[a.slot].id] : null, x = rec ? b.pouch[a.slot].stats || {} : {};
    for (const f of foes) {
      let d = 0;
      if (rec && (rec.target === 'all' || (rec.target === 'one' && f.e === target))) {
        if (x.slow) d += 100 / f.e.spd * 0.35 * x.slow;
        if (x.push) d += 100 / f.e.spd * (x.push / 100) * (f.e.boss ? 0.5 : 1);
      }
      if (a.type === 'art' && h.art?.id === 'harpoon' && f.e === target) d += 100 / f.e.spd * (f.e.boss ? 0.4 : 0.8);
      if (d) { f.t += d; f.delayed = true; }
    }
  }
  let heroT = h.t + 100 / h.spd * actionCost(b, a), first = true;
  const lowest = list => list.reduce((best, x) => (!best || x.t < best.t ? x : best), null);
  while (order.length < n) {
    const foe = lowest(foes), mate = lowest(mates);
    if (mate && mate.t <= heroT && (!foe || mate.t <= foe.t)) { order.push({ key: mate.key, side: 'ally' }); mate.t += mate.step; continue; }
    if (!foe || foe.t > heroT) { order.push({ key: 'hero', side: 'hero', next: first }); first = false; heroT += 100 / h.spd; continue; }
    foe.turns++; foe.t += 100 / foe.e.spd;
    let stop = foe.broken ? 'broken' : null; foe.broken = false;
    for (const k in foe.hold) if (foe.hold[k] > 0) { foe.hold[k]--; stop ||= k; }
    order.push({ key: foe.key, side: 'enemy', stop, big: !stop && !!foe.e.boss && foe.turns % 3 === 0, delayed: !!foe.delayed });
    foe.delayed = false;
  }
  return order;
}

export function act(b, a, rnd = Math.random) {
  if (!canAct(b, a)) return null;
  const events = [], h = b.hero, p = h.p;
  const target = b.enemies.find(e => e.key === a.target && e.hp > 0) || alive(b)[0];
  let cost = 1;
  h.guard = false;
  b.turns++;
  cost = actionCost(b, a);
  if (a.type === 'run') { b.over = 'run'; return events; }
  // 自分の状態異常
  for (const k of ['burn', 'poison']) if (h.st[k]) {
    const v = Math.max(1, Math.round(h.maxhp * (k === 'burn' ? 0.05 : 0.04)));
    h.hp = Math.max(0, h.hp - v); events.push({ type: 'dot', st: k, value: v });
    if (--h.st[k] <= 0) delete h.st[k];
  }
  checkEnd(b, events);
  if (b.over) return events;
  if (p.regenE) heal(b, h.maxhp * p.regenE / 100, events);
  const atk = h.atk * (1 + (h.atkN ? h.atkUp : 0) / 100);
  const wt = h.wtype;
  const strike = (amount, o = {}) => {
    const crit = rnd() * 100 < (p.critE || 0) + (h.critN ? h.critUp : 0) + (wt === 'blade' ? 10 : 0);
    const boost = 1 + ((target.boss ? p.bossE || 0 : 0) + (target.broken ? p.brokenE || 0 : 0)) / 100;
    const dealt = hit(b, target, amount * boost, events, { ...o, crit, critDmg: p.critDmg });
    if (p.leech) heal(b, dealt * p.leech / 100, events);
  };
  // ユノの殴り・突きでは、敵の防御は半分だけ効く。序盤は攻撃(14〜30)に防御(8〜22)が重く、
  // 殴りの大半を削られて主との戦いが28〜30手まで延びていたため。終盤は攻撃が防御を大きく
  // 上回るので効き目は小さい。道具・仲間の傷は別計算のまま
  const def = wt === 'spear' ? 0 : defOfEnemy(target, p.pierceE || 0) * 0.5;
  if (a.type === 'attack') {
    const mul = WEAPON_TYPES[wt]?.mul ?? 1, hits = wt === 'blade' ? 2 : 1;
    const brk = Math.round(target.brMax * ((p.brkE || 0) / 1000 + (wt === 'hammer' ? 0.12 : 0)));
    for (let i = 0; i < hits && target.hp > 0; i++) strike(Math.max(atk * 0.3, (atk * 1.5 - def) * vary(rnd) + atk * 0.15) * mul, { brk: Math.round(brk / hits) });
    b.cc = Math.min(CC_MAX, b.cc + 2 + (p.ccHit || 0) + (wt === 'staff' ? 1 : 0));
  }
  if (a.type === 'skill') {
    b.cc -= SKILL_COST;
    const amount = Math.max(atk * 0.8, (atk * 3.2 - def) * vary(rnd) + atk * 0.3) * (1 + (p.skillUp || 0) / 100);
    const elem = h.welem || undefined, main = target;
    strike(amount, { elem, brk: Math.round(main.brMax * 0.3 * (1 + (p.brkE || 0) / 100)) });
    if (wt === 'spear') for (const e of alive(b)) if (e !== main) hit(b, e, amount * 0.35, events, { elem });
  }
  if (a.type === 'art') { b.cc -= h.art.cost; useArt(b, h.art.id, target, atk, def, strike, events, rnd); }
  if (a.type === 'guard') { h.guard = true; b.cc = Math.min(CC_MAX, b.cc + 3 + (h.atype === 'robe' ? 1 : 0)); events.push({ type: 'guard' }); }
  if (a.type === 'item') {
    const it = b.pouch[a.slot];
    b.cc -= itemCost(b, it);
    events.push({ type: 'use', item: it.id });
    useItem(b, it, target, events, rnd);
  }
  for (const k of ['atk', 'def', 'crit', 'counter']) if (h[k + 'N'] > 0) h[k + 'N']--;
  if (h.shield > 0) h.shield--;
  h.t += (100 / h.spd) * cost;
  checkEnd(b, events);
  if (!b.over) enemyTurns(b, events, rnd);
  return events;
}

/** 特殊な杖の奥義。威力は杖の品質ランクが1つ上がるごとに+8% */
function useArt(b, id, target, atk, def, strike, events, rnd) {
  const h = b.hero, up = (1 + 0.08 * h.wrank) * (1 + (h.p.skillUp || 0) / 100), elem = h.welem || undefined;
  const amount = mul => Math.max(atk * 0.5, atk * 2 * vary(rnd) - def) * mul * up;
  const shieldUp = () => { h.barrier = Math.max(h.barrier, Math.round(h.maxhp * 0.2 * up)); events.push({ type: 'buff' }); };
  const all = (mul, o, then) => { for (const e of alive(b)) { hit(b, e, amount(mul), events, o(e)); if (e.hp > 0) then?.(e); } };
  if (id === 'reap') { const before = target.hp; strike(amount(1.6), { elem }); heal(b, (before - target.hp) * 0.5, events); }
  if (id === 'fireflies') all(0.9, () => ({ elem }));
  if (id === 'quake') all(0.7, e => ({ brk: Math.round(e.brMax * 0.5) }));
  if (id === 'harpoon') { strike(amount(1.7), { elem }); if (target.hp > 0) target.t += (100 / target.spd) * (target.boss ? 0.4 : 0.8); }
  if (id === 'haze') all(0.8, () => ({ elem: 'fire' }), e => inflict(e, 'burn', { n: 3, v: Math.round(atk * 0.25 * up) }, events));
  if (id === 'chorus') { for (const a of standing(b)) for (let i = 0; i < 2 && alive(b).length; i++) { const t = a.t; allyTurn(b, a, events, rnd); a.t = t; } shieldUp(); }
  if (id === 'mirror') { shieldUp(); h.counter = Math.round(60 * up); h.counterN = 4; }
  if (id === 'icebind') { strike(amount(1.5), { elem: 'ice' }); if (target.hp > 0 && rnd() < (target.boss ? 0.5 : 1)) inflict(target, 'freeze', { n: 1 }, events); }
  if (id === 'roar') all(0.8, () => ({ elem }), e => { e.weaken = Math.max(e.weaken, 30); });
  if (id === 'meteors') for (let i = 0; i < 4 && alive(b).length; i++) { const l = alive(b), e = l[Math.floor(rnd() * l.length) % l.length]; hit(b, e, amount(0.6), events, { elem }); }
}

/** 仲間の手番。役割に合わせて自分で動く */
function allyTurn(b, a, events, rnd) {
  a.turns++;
  a.t += 100 / a.spd;
  if (a.p.regenE) healAlly(a, a.maxhp * a.p.regenE / 100, events);
  const h = b.hero, foe = () => alive(b).sort((x, y) => (y.broken - x.broken) || x.hp - y.hp)[0];
  const strike = (e, mul, o = {}) => {
    const crit = rnd() * 100 < (a.p.critE || 0);
    const amount = Math.max(a.atk * 0.3, (a.atk * 1.5 - defOfEnemy(e, a.p.pierceE || 0)) * vary(rnd) + a.atk * 0.15) * mul * (1 + ((e.boss ? a.p.bossE || 0 : 0) + (e.broken ? a.p.brokenE || 0 : 0)) / 100) * (o.elem ? 1 + (a.p['up' + ELEM_KEY[o.elem]] || 0) / 100 : 1) * (h.wtype === 'baton' ? 1.2 : 1);
    const dealt = hit(b, e, amount, events, { ...o, crit, critDmg: a.p.critDmg });
    if (a.p.leech) healAlly(a, dealt * a.p.leech / 100, events);
  };
  const say = act => events.push({ type: 'ally', from: a.key, act });
  const third = a.turns % 3 === 0;
  if (a.role === 'nurse') {
    const hurt = [{ hp: h.hp, max: h.maxhp, hero: true }, ...standing(b).map(x => ({ hp: x.hp, max: x.maxhp, ally: x }))].sort((x, y) => x.hp / x.max - y.hp / y.max)[0];
    if (hurt.hp / hurt.max < 0.7) { say('heal'); const v = a.maxhp * 0.22 * (1 + (a.p.healUp || 0) / 100) + hurt.max * 0.06; if (hurt.hero) heal(b, v, events); else healAlly(hurt.ally, v, events); return; }
  }
  if (a.role === 'guard' && third) { say('guard'); h.barrier = Math.max(h.barrier, Math.round(a.def * 1.6 + a.maxhp * 0.06)); events.push({ type: 'buff' }); return; }
  if (a.role === 'furnace' && third) { say('skill'); for (const e of alive(b)) { strike(e, 0.9, { elem: 'fire' }); if (e.hp > 0) inflict(e, 'burn', { n: 2, v: Math.round(a.atk * 0.25 * (1 + (a.p.upFire || 0) / 100)) }, events); } return; }
  const e = foe(); if (!e) return;
  if (a.role === 'hammer') { say(third ? 'skill' : 'attack'); strike(e, third ? 1.6 : 1, { brk: Math.round(e.brMax * (third ? 0.4 : 0.12) * (1 + (a.p.brkE || 0) / 100)) }); }
  else if (a.role === 'frost') { say(third ? 'skill' : 'attack'); strike(e, third ? 1.4 : 1, { elem: 'ice' }); if (third && e.hp > 0 && rnd() < (e.boss ? 0.25 : 0.55)) inflict(e, 'freeze', { n: 1 }, events); }
  else { say('attack'); strike(e, 1, a.role === 'furnace' ? { elem: 'fire' } : a.role === 'wind' ? { elem: 'wind' } : {}); if (a.role === 'wind' && a.turns % 2 === 0) b.cc = Math.min(CC_MAX, b.cc + 1); }
  if (a.p.ccHit && a.turns % 3 === 0) b.cc = Math.min(CC_MAX, b.cc + a.p.ccHit);
}

/** 敵の一撃。仲間には「かばう」と属性の備えだけが効く */
function hitAlly(b, foe, a, atk, el, events, rnd) {
  let dmg = Math.max(Math.ceil(atk * 0.12), Math.round((atk - a.def * 0.7) * vary(rnd)));
  if (el) dmg = Math.ceil(dmg * (1 - Math.min(80, a.p['res' + ELEM_KEY[el]] || 0) / 100));
  dmg = Math.ceil(dmg * (1 - Math.min(50, (a.p.guardUp || 0) + (a.role === 'guard' ? 20 : 0)) / 100));
  a.hp = Math.max(0, a.hp - dmg);
  events.push({ type: 'ahurt', from: foe.key, who: a.key, value: dmg });
  if (a.p.thorns && dmg) hit(b, foe, dmg * a.p.thorns / 100, events);
  if (!a.hp) events.push({ type: 'adown', who: a.key });
}

function enemyTurns(b, events, rnd) {
  const h = b.hero, p = h.p;
  for (let guard = 0; guard < 60; guard++) {
    const next = alive(b).sort((x, y) => x.t - y.t)[0], mate = standing(b).sort((x, y) => x.t - y.t)[0];
    if (mate && mate.t <= h.t && (!next || mate.t <= next.t)) { allyTurn(b, mate, events, rnd); checkEnd(b, events); if (b.over) return; continue; }
    if (!next || next.t > h.t) break;
    next.turns++;
    next.t += 100 / next.spd;
    let skip = next.broken;
    next.broken = false;
    for (const k of ['burn', 'poison']) if (next.st[k]) {
      const v = Math.max(1, Math.round(next.st[k].v * (next.weak === 'fire' && k === 'burn' ? 1.5 : 1)));
      next.hp = Math.max(0, next.hp - v); events.push({ type: 'dmg', to: next.key, value: v, dot: k });
      if (--next.st[k].n <= 0) delete next.st[k];
    }
    if (next.hp === 0) { events.push({ type: 'down', to: next.key }); checkEnd(b, events); if (b.over) return; continue; }
    for (const k of ['freeze', 'para', 'sleep']) if (next.st[k]) { skip = true; if (--next.st[k].n <= 0) delete next.st[k]; events.push({ type: 'skip', from: next.key, st: k }); }
    if (!skip) {
      const big = next.boss && next.turns % 3 === 0;
      const atk = next.atk * (1 - next.weaken / 100) * (big ? 1.7 : 1);
      // 狙う相手: ユノ 2、守りの仲間 4、ほかの仲間 1.5。主の大技は全員に届く
      const el0 = big || next.turns % 2 === 0 ? next.elem : null;
      const mates = standing(b), weights = mates.map(m => (m.role === 'guard' ? 4 : 1.5)), total = 2 + weights.reduce((x, y) => x + y, 0);
      let aim = null;
      if (mates.length && !big) { let r = rnd() * total - 2; for (let i = 0; i < mates.length && r >= 0; i++) { r -= weights[i]; if (r < 0) aim = mates[i]; } }
      if (big) for (const m of mates) hitAlly(b, next, m, atk * 0.6, el0, events, rnd);
      if (aim) { hitAlly(b, next, aim, atk, el0, events, rnd); checkEnd(b, events); if (b.over) return; continue; }
      if (h.atype === 'light' && !big && rnd() < 0.15) { events.push({ type: 'dodge', from: next.key }); continue; }
      const def = h.def * (1 + (h.defN ? h.defUp : 0) / 100);
      let dmg = Math.max(Math.ceil(atk * 0.12), Math.round((atk - def * 0.7) * vary(rnd)));
      const el = big || next.turns % 2 === 0 ? next.elem : null;
      if (el) dmg = Math.ceil(dmg * (1 - Math.min(80, p['res' + ELEM_KEY[el]] || 0) / 100));
      if (h.guard) dmg = Math.ceil(dmg * Math.max(0.2, 0.5 - (p.guardUp || 0) / 200));
      if (big && h.atype === 'heavy') dmg = Math.ceil(dmg * 0.7);
      if (h.barrier > 0) { const used = Math.min(h.barrier, dmg); h.barrier -= used; dmg -= used; events.push({ type: 'barrier', value: used }); }
      h.hp = Math.max(0, h.hp - dmg);
      events.push({ type: 'hurt', from: next.key, value: dmg, big });
      const back = (p.thorns || 0) + (h.counterN ? h.counter : 0);
      if (back && dmg) hit(b, next, dmg * back / 100, events);
      const st = next.inflict;
      if (st && !h.st[st] && !h.shield && rnd() < (big ? 0.6 : 0.22) && rnd() * 100 >= (p['no' + st[0].toUpperCase() + st.slice(1)] || 0)) {
        if (st === 'freeze' || st === 'para') { h.t += (100 / h.spd) * (st === 'freeze' ? 0.8 : 0.6); events.push({ type: 'hstatus', st }); }
        else { h.st[st] = 3; events.push({ type: 'hstatus', st }); }
      }
    }
    checkEnd(b, events);
    if (b.over) return;
  }
  if (h.regenN > 0 && h.hp > 0) { h.regenN--; heal(b, h.regen, events); }
}
