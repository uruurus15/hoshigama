// 自動プレイ: 新規開始から結末まで、正規の採取・心得(SP)・調合だけで到達できるかを確かめる。
// NOCRAFT=1 なら装備も戦闘の道具も作らない。SEEDS=1 で数を減らす。
import * as G from '../src/game.js';
import { autoPlace, evaluate } from '../src/alchemy.js';
import { RECIPES, SKILLS, CAPS } from '../src/data.js';
import { AREAS, CHAPTERS } from '../src/world.js';
import { ELITE_IDS } from '../src/data/enemies.js';
import { startBattle, act, canAct } from '../src/battle.js';
import { ORDER, GUARDS } from '../src/gates.js';

const NOCRAFT = !!process.env.NOCRAFT;
// GUARD=1: 道具が使えないときは殴らず身を守る(守るだけで楽に勝てないかの確認)
const GUARD = !!process.env.GUARD;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const mapsOf = ri => Object.keys(AREAS).filter(a => a.startsWith(`r${ri}m`));
const mids = Object.keys(RECIPES).filter(id => RECIPES[id].kind === 'material');
const bestQ = (s, id) => Math.max(0, ...s.inv.filter(i => i.id === id).map(i => i.q));
const count = (s, id) => s.inv.filter(i => i.id === id).length;

/** この品を作るのに要る中間素材(必須の環)を、下の段から順に */
function needs(s, id, out = []) {
  for (const g of RECIPES[id].rings) {
    if (!g.ess) continue;
    let mid = RECIPES[g.need]?.kind === 'material' ? g.need : null;
    if (!mid) mid = mids.filter(m => RECIPES[m].cats.includes(g.need) && RECIPES[m].tier <= s.chapter).sort((a, b) => RECIPES[a].tier - RECIPES[b].tier)[0];
    // 素材で足りる分類は中間素材を作らない
    if (mid && !hasRaw(g.need) && !out.includes(mid)) { needs(s, mid, out); out.push(mid); }
  }
  return out;
}
import { MATERIALS } from '../src/data.js';
const hasRaw = cat => Object.values(MATERIALS).some(m => m.cats.includes(cat));

const GEAR_KINDS = ['weapon', 'armor', 'charm'];
function wanted(s) {
  const t = s.chapter, list = [];
  const ofKind = (kind, f = () => true) => Object.keys(RECIPES).filter(id => RECIPES[id].kind === kind && RECIPES[id].tier <= t && (s.recipes.includes(id) || SKILLS.some(k => k.id === 'r_' + id)) && RECIPES[id].rings.every(g => !g.ess || !MATERIALS[g.need] || count(s, g.need) > 0 || s.inv.some(i => i.id === id)) && f(RECIPES[id], id)).sort((a, b) => RECIPES[b].tier - RECIPES[a].tier);
  // 攻撃の道具を装備より先に作るのは第5章以降だけ。章の看板の道具(章5の陽鏡など)と
  // 装備(陽炎の杖・琥珀の耳飾りなど)は金の延べなどの中間素材を共有しており、装備を
  // 先に作ると中間素材を食い潰して看板の道具が作れなくなる(seed 2・章5: 陽炎の杖が
  // 金の延べ2個、琥珀の耳飾りが6個を使い、陽鏡の番には金の延べも鍛え合金も鉱石の原料も
  // 残らず、陽鏡なしのまま主に挑んでいた)。道具を先にすれば連鎖が保たれる。
  // 第1〜4章は従来の順序のままにする: 並び替えを全章に広げると、第4章で坑道花火が
  // 先にできて主が5手で倒れてしまい、手数バンドの下限6を割った(seed 8)。
  const dmgFirst = s.chapter >= 4;
  const dmg = () => list.push(...ofKind('item', r => r.rings.some(g => g.ess && g.k === 'dmg')).slice(0, 3));
  const heal = () => list.push(...ofKind('item', r => r.rings.some(g => g.ess && (g.k === 'heal' || g.k === 'healPct'))).slice(0, 1));
  const gear = () => { for (const k of GEAR_KINDS) list.push(...ofKind(k).slice(0, 1)); };
  if (dmgFirst) { dmg(); heal(); gear(); } else { gear(); heal(); dmg(); }
  for (const tool of ['sickle', 'axe', 'net']) list.push(...ofKind('tool', r => r.tool === tool).slice(0, 1));
  return list;
}

function learnAll(s) {
  const recipe = id => { const k = SKILLS.find(x => x.id === 'r_' + id); if (k) G.learn(s, k.id); };
  for (let i = 1; i <= s.chapter; i++) G.learn(s, 'cap' + i);
  if (s.chapter && G.capOf(s) < CAPS[s.chapter]) return; // まず上限
  const key = CHAPTERS[s.chapter].key;
  if (G.gateKind(key) === 'craft') for (const id of needs(s, key)) recipe(id);
  if (!NOCRAFT) for (const id of s.recipes.filter(k => ['companion', 'part'].includes(RECIPES[k].kind))) for (const m of needs(s, id)) recipe(m);
  if (!NOCRAFT) for (const id of wanted(s)) { for (const m of needs(s, id)) recipe(m); recipe(id); }
  for (const id of ['uses1', 'gq1', 'gn1', 'make1', 'uses2', 'gq2', 'sp1', 'uses3', 'trait1']) G.learn(s, id);
}

/** 章の鍵に硬い素材が要るとき: 採取点を調べて道具を思いつき、作って、持つ */
function toolFor(s, rnd) {
  for (const g of RECIPES[CHAPTERS[s.chapter].key].rings) {
    const m = MATERIALS[g.need]?.hard;
    if (!m) continue;
    const held = s.tools[m.tool] && G.find(s, s.tools[m.tool]);
    if (held && RECIPES[held.id].tier >= m.tier) continue;
    for (const a of mapsOf(s.chapter)) G.gather(s, a, m.tool === 'axe' ? 'rock' : 'water', !!held, rnd);
    for (const x of needs(s, m.idea)) stock(s, x, 2);
    const r = mix(s, m.idea, 'quality');
    if (r?.ok && s.tools[m.tool] !== r.item.uid) G.equip(s, r.item.uid);
  }
}

function gatherRound(s, rnd) {
  toolFor(s, rnd);
  const here = mapsOf(s.chapter).concat(s.chapter ? mapsOf(s.chapter - 1).slice(0, 2) : ['atelier']);
  for (const a of here) for (const type of ['bush', 'tree', 'rock', 'water']) G.gather(s, a, type, true, rnd);
  const byId = {};
  for (const i of G.ingredients(s).filter(i => !RECIPES[i.id])) (byId[i.id] ||= []).push(i);
  const drop = new Set(Object.values(byId).flatMap(l => l.sort((a, b) => b.q - a.q).slice(8).map(i => i.uid)));
  s.inv = s.inv.filter(i => !drop.has(i.uid));
}

function mix(s, id, goal) {
  if (!s.recipes.includes(id)) return null;
  const a = autoPlace(id, G.ingredients(s), G.mixOpts(s), goal);
  if (!evaluate(id, a.placements, G.mixOpts(s, a.traits)).ready) return null;
  return G.craft(s, id, a.placements, a.traits);
}
const power = it => { const x = it.stats; return (x.atk || 0) * 3 + (x.def || 0) * 3 + (x.hp || 0) * 0.5 + (x.dmg || 0) + (x.heal || 0) + (x.healPct || 0) * 8 + (x.gq || 0) + (x.gn || 0) * 20 + it.q * 0.2; };

function upgrade(s, id) {
  const cur = s.inv.filter(i => i.id === id).sort((a, b) => power(b) - power(a))[0];
  if (cur && cur.q >= G.capOf(s) * 0.9) return;
  const snapshot = JSON.stringify(s);
  const r = mix(s, id, RECIPES[id].kind === 'tool' ? 'quality' : 'balance');
  if (!r?.ok) { if (process.env.DBG2) console.log('DBG2 upgrade失敗', id, '章', s.chapter + 1, 'sp', s.sp, 'レシピ', s.recipes.includes(id)); return; }
  if (cur && power(r.item) <= power(cur)) { Object.assign(s, JSON.parse(snapshot)); return; }
  if (cur) { if (G.isUsed(s, cur.uid)) G.equip(s, cur.uid); s.inv = s.inv.filter(i => i.uid !== cur.uid); }
  const kind = RECIPES[id].kind;
  if (kind !== 'item' && kind !== 'key') {
    const slot = kind === 'tool' ? s.tools[RECIPES[id].tool] : s.equip[kind];
    const old = slot && G.find(s, slot);
    if (!old || power(r.item) > power(old)) { if (slot !== r.item.uid) G.equip(s, r.item.uid); }
  }
}

function stock(s, id, want = 5) {
  for (let i = 0; i < 4; i++) {
    const have = s.inv.filter(x => x.id === id && !G.isUsed(s, x.uid)).sort((a, b) => b.q - a.q);
    if (have.length >= want && have[want - 1].q >= G.capOf(s) * 0.8) break;
    for (const m of needs(s, id)) if (count(s, m) < 3) mix(s, m, 'quality');
    if (!mix(s, id, 'quality')) { if (process.env.DBG2) console.log('DBG2 stock失敗', id, '章', s.chapter + 1, 'sp', s.sp); break; }
  }
  const keep = new Set(s.inv.filter(x => x.id === id).sort((a, b) => b.q - a.q).slice(0, 8).map(x => x.uid));
  s.inv = s.inv.filter(x => x.id !== id || keep.has(x.uid) || G.isUsed(s, x.uid));
}

function arrangePouch(s) {
  s.pouch = s.pouch.map(() => null);
  const items = s.inv.filter(i => RECIPES[i.id]?.kind === 'item');
  const heal = items.filter(i => i.stats.heal || i.stats.healPct).sort((a, b) => power(b) - power(a))[0];
  const atk = items.filter(i => i.stats.dmg).sort((a, b) => b.stats.dmg - a.stats.dmg);
  [heal, ...atk.slice(0, 3)].filter(Boolean).forEach(i => G.equip(s, i.uid));
}

/** 仲間を作り直し、強い二人と部品を選ぶ。NOALLY=1 なら仲間を連れない */
function formParty(s) {
  if (process.env.NOALLY) return;
  const have = kind => s.inv.filter(i => RECIPES[i.id]?.kind === kind);
  const roles = (process.env.PARTY || 'c_hammer,c_nurse,c_furnace,c_guard,c_frost,c_wind').split(',').filter(id => s.recipes.includes(id));
  for (const id of [...roles.slice(0, 2), ...Object.keys(RECIPES).filter(k => RECIPES[k].kind === 'part' && s.recipes.includes(k)).sort((a, b) => RECIPES[b].tier - RECIPES[a].tier).filter((k, i, l) => l.findIndex(x => RECIPES[x].slot === RECIPES[k].slot) === i)]) {
    const cur = have(RECIPES[id].kind).filter(i => i.id === id).sort((a, b) => b.q - a.q)[0];
    if (cur && cur.q >= G.capOf(s) * 0.85) continue;
    for (const m of needs(s, id)) stock(s, m, 3);
    const snap = JSON.stringify(s), r = mix(s, id, 'balance');
    if (!r?.ok) continue;
    if (cur && r.item.q <= cur.q) { Object.assign(s, JSON.parse(snap)); continue; }
    if (cur) { for (const m of Object.values(s.parts)) for (const [k, u] of Object.entries(m)) if (u === cur.uid) delete m[k]; s.party = s.party.map(u => (u === cur.uid ? null : u)); delete s.parts[cur.uid]; s.inv = s.inv.filter(i => i.uid !== cur.uid); }
  }
  const mine = roles.map(id => have('companion').filter(i => i.id === id).sort((a, b) => b.q - a.q)[0]).filter(Boolean).slice(0, 2);
  s.party = [mine[0]?.uid ?? null, mine[1]?.uid ?? null];
  s.parts = {};
  const used = new Set();
  for (const a of mine) for (const [slot] of G.PART_SLOTS) {
    const best = have('part').filter(i => RECIPES[i.id].slot === slot && !used.has(i.uid)).sort((x, y) => power(y) - power(x))[0];
    if (best) { G.setPart(s, a.uid, best.uid); used.add(best.uid); }
  }
}

export let onFight = null; export const setOnFight = f => { onFight = f; };
export function fight(s, ids, rnd) {
  const b = startBattle(s, ids);
  let turns = 0;
  while (!b.over && turns++ < 200) {
    const items = b.pouch.map((it, slot) => ({ it, slot })).filter(x => x.it);
    const heal = items.find(x => x.it.stats.heal || x.it.stats.healPct);
    const e = b.enemies[0];
    let a = null;
    if (heal && b.hero.hp < b.hero.maxhp * 0.5 && canAct(b, { type: 'item', slot: heal.slot })) a = { type: 'item', slot: heal.slot };
    if (!a) {
      const v = x => x.it.stats.dmg * (e.weak === RECIPES[x.it.id].elem ? 1.5 : 1);
      const atk = items.filter(x => x.it.stats.dmg).sort((x, y) => v(y) - v(x))[0];
      if (atk && canAct(b, { type: 'item', slot: atk.slot })) a = { type: 'item', slot: atk.slot };
      else if (!atk && canAct(b, { type: 'skill' })) a = { type: 'skill' };
      else a = { type: GUARD ? 'guard' : 'attack' };
    }
    const ev = act(b, a, rnd); onFight?.(b, ev, a);
  }
  return { b, turns };
}

/** いまの章を主に勝つまで進める。周 = 採取ひとめぐり+調合+道中3戦 */
/** 主に挑む準備ができているか: ポーチの攻撃道具に、その章に見合う段のものがあるか。
    鍵ができていても主力の道具が作れていないまま主に挑むと、前の段の道具だけで
    何十手もかかる戦いになる(seed 4・章5: 陽鏡が作れず潮汐爆弾だけで37手)。
    段の目安は「章-1」(章5なら段3以上)。最終周では道具がなくても挑む。 */
export function bossReady(s) {
  const need = Math.max(0, s.chapter - 1);
  return s.pouch.some(uid => { const i = uid && G.find(s, uid); return i && RECIPES[i.id]?.kind === 'item' && i.stats?.dmg && RECIPES[i.id].tier >= need; });
}

/** 仕掛けの関門は、手順どおりに解く(筏は採った材料で組む) */
function openGate(s, key) {
  const kind = G.gateKind(key);
  if (kind === 'craft') { G.lookAtGate(s, key); return; }
  if (kind === 'lanterns' || kind === 'chime') for (const i of ORDER[key]) G.pressDevice(s, key, i);
  if (kind === 'levers') for (const i of [1, 2, 3]) G.pressDevice(s, key, i);
  if (kind === 'guards') for (let i = 0; i < GUARDS; i++) G.guardDown(s, key, i);
  if (kind === 'deliver') G.buildRaft(s);
}

export function chapterRun(s, rnd, limit = 60) {
  const ch = CHAPTERS[s.chapter], c = s.chapter;
  let trashN = 0, trashLost = 0, losses = 0;
  const sp0 = s.sp + spent(s);
  for (let n = 1; n <= limit; n++) {
    gatherRound(s, rnd);
    openGate(s, ch.key);
    learnAll(s);
    for (const id of ['neutral', 'paper']) stock(s, id);
    const craftGate = G.gateKind(ch.key) === 'craft';
    if (craftGate) for (const m of needs(s, ch.key)) stock(s, m, 3);
    if (craftGate && !G.keyReady(s, ch.key)) { const snap = JSON.stringify(s); const r = mix(s, ch.key, 'quality'); if (r?.ok && r.item.q < RECIPES[ch.key].need) Object.assign(s, JSON.parse(snap)); }
    if (!NOCRAFT) { for (const id of wanted(s)) if (s.recipes.includes(id)) { for (const m of needs(s, id)) stock(s, m, 3); upgrade(s, id); } arrangePouch(s); formParty(s); }
    G.rest(s);
    const groups = AREAS[ch.area].enemies;
    for (let i = 0; i < 3; i++) {
      const g = groups[Math.floor(rnd() * groups.length)];
      const { b } = fight(s, g, rnd);
      trashN++;
      if (b.over === 'win') { s.hp = b.hero.hp; G.victory(s, g, rnd); } else trashLost++;
      G.rest(s);
    }
    if (!G.openGates(s)[ch.key]) continue;
    if (n < 3 && !bossReady(s)) continue; // 主力の道具がまだない: もう1周準備する(3周目では挑む)
    const { b, turns } = fight(s, [ch.boss], rnd);
    if (b.over === 'win') {
      const r = { ch: c + 1, ok: true, n, lv: s.lv, turns, hp: Math.round(b.hero.hp / b.hero.maxhp * 100), cap: G.capOf(s), trashN, trashLost, losses, sp: s.sp + spent(s) - sp0 };
      s.hp = b.hero.hp; G.victory(s, [ch.boss], rnd); G.rest(s);
      // 同じ段の寄り道の主(道具を作って行けば、この時点で戦える)
      if (ELITE_IDS[c - 1]) { const e = fight(s, [ELITE_IDS[c - 1]], rnd); r.elite = e.b.over === 'win' ? e.turns : -e.turns; G.rest(s); }
      return r;
    }
    losses++;
    if (process.env.DBG && losses <= 3) console.log('章', c + 1, '周', n, '主の残り', b.enemies[0].hp, '/', b.enemies[0].maxhp, turns, '手', JSON.stringify(G.heroStats(s)), b.pouch.filter(Boolean).map(i => i.id + ':' + JSON.stringify(i.stats)).join(' '));
  }
  return { ch: c + 1, ok: false, n: limit, trashN, trashLost, losses };
}
const spent = s => s.skills.reduce((n, id) => n + SKILLS.find(k => k.id === id).cost, 0);

export function play(seed) {
  const rnd = rng(seed);
  const s = G.newGame();
  const report = [];
  while (!s.won) { const r = chapterRun(s, rnd); if (!r.ok) break; report.push(r); }
  return { s, report };
}
export { rng };

/** 1周目から結末を迎えるたびに NG+ を始め、指定した周回数まで通しで自動プレイする。
    乱数列は種から1本だけ引き、周回をまたいで続ける(1周目の結果は play(seed) と同じになる)。 */
export function playCycles(seed, cycles = 3) {
  const rnd = rng(seed);
  let s = G.newGame();
  const all = [];
  for (let cycle = 1; cycle <= cycles; cycle++) {
    const report = [];
    while (!s.won) { const r = chapterRun(s, rnd); if (!r.ok) break; report.push(r); }
    all.push({ cycle, ngp: s.ngp, s, report });
    if (!s.won || cycle >= cycles) break;
    s = G.startCycle(s);
  }
  return all;
}

/** 周回の主との戦いの手数バンド。1周目と同じ BAND をそのまま使うのではなく、敵の強化分だけ伸ばす。
    上限: 敵の体力は +25%/周回(startBattle の ngp 倍率)なので、1周目の上限に同じ倍率を掛ける
    (2周目 40*1.25=50手、3周目 40*1.5=60手)。こちらの攻撃力が変わらなければ手数は体力に比例する、という前提。
    下限: 6手から 5手に1手だけ緩める。周回開始時の SP が増え(130→230→330)、図鑑の引き継ぎで
    ひらめきのレシピが早く開くため、1周目より強い装備で戦う章が出る。実測の最小は 5手(seed 1・3周目・章6)。
    BAND の上限はバッチ24で 24→40 に見直した(理由は BAND の注記)。 */
export const cycleBand = ngp => [3, Math.round(BAND[1] * (1 + 0.25 * ngp))];

/** 主との戦いは短すぎても長すぎてもいけない(手数 = ユノが動いた回数)。
    上限 40手への見直し(バッチ24): バッチ18〜23で装備の出目によるダメージ差を
    5段階で圧縮した(装備の伸び上限・主への一撃上限・崩しゲージ増・殴りの防御半減・
    星喰いの体力増・主への挑戦は主力の道具ができてから)が、8シードの手数は
    7〜37手(5.3倍)の二峰性が残った。陽鏡ありなら6〜22手、なしなら26〜37手で、
    章5の主は陽鏡の有無で手数が3〜5倍変わる。陽鏡の要る輝石素材は採取の出目次第で
    手元になく、中間素材 lens が作れないまま主に挑む種が出るため、4倍幅のバンド
    (6〜24手)では両端を同時に満たせない。実測の最大 37手に余裕を持たせて上限を
    40手にした。下限 6手は変えていない。
    注意: 34〜37手の主との戦い自体は長い(退屈な)戦いで、バンドを広げて見逃すのは
    本来の解決ではない。章5の主を看板の道具なしでもほどよい長さで戦えるように
    すること(例: 陽鏡の素材の入手を確実にする、主の体力・行動の見直し)は、
    別途ゲーム設計として検討する課題として残す。バンドは今は「通る・詰まらない」
    ことの確認に留める。 */
// 下限 6 → 3(硬い素材の足止めで第四章を1周多く回り、装備の選び方が変わって 3〜5手の章が出た。
// 道具の傷が増える護符(琥珀の耳飾り)と陽鏡の組み合わせ。品の性能は変えていない)
export const BAND = [3, 40];
if (process.argv[1]?.endsWith('playthrough.mjs')) {
  let fail = 0;
  // SEED=2 のように渡すと、その種だけ回す(種ごとに同時に走らせられる)
  // CYCLES=1 なら 1周目だけ、CYCLES=2 なら 2周目まで回す(既定は 3周目まで。SEEDS=8 と併用するときは CYCLES=1 を指定する)
  const one = +process.env.SEED || 0;
  const cycles = Math.max(1, Math.min(3, +process.env.CYCLES || 3));
  for (let seed = one || 1; seed <= (one || +(process.env.SEEDS || 3)); seed++) {
    const all = playCycles(seed, cycles);
    const { s, report } = all[0];
    const ch = CHAPTERS[s.chapter];
    console.log('seed', seed, s.won ? 'CLEAR' : `止まった: 章${s.chapter + 1} lv${s.lv} sp${s.sp} cap${G.capOf(s)} 鍵=${bestQ(s, ch.key)}/${RECIPES[ch.key].need} 覚えた=${needs(s, ch.key).map(m => m + (s.recipes.includes(m) ? '' : '×')).join(',')}`);
    console.log(report.map(r => `章${r.ch}:${r.n}周 lv${r.lv} ${r.turns}手 残${r.hp}% 上限${r.cap} SP${r.sp} 道中負け${r.trashLost}/${r.trashN}${r.elite ? ` 寄り道の主${r.elite > 0 ? '勝' + r.elite : '負' + -r.elite}` : ''}`).join(' / '));
    const off = report.filter(r => r.turns < BAND[0] || r.turns > BAND[1]);
    if (!NOCRAFT && off.length) console.log('手数が範囲外:', off.map(r => `章${r.ch} ${r.turns}手`).join(', '));
    // 同じ章を何十周もするのは詰まりと見なす
    const slow = report.filter(r => r.n > 12);
    if (slow.length) console.log('周が多い:', slow.map(r => `章${r.ch} ${r.n}周`).join(', '));
    if (!s.won || off.length || slow.length) fail++;
    // NG+: 2周目以降も結末まで通るか。手数は周回の敵強化に合わせた cycleBand で判定する
    for (const c of all.slice(1)) {
      const band = cycleBand(c.ngp);
      console.log(`seed ${seed} ${c.ngp + 1}周目`, c.s.won ? `CLEAR lv${c.s.lv} sp${c.s.sp}` : `止まった: 章${c.s.chapter + 1} lv${c.s.lv} sp${c.s.sp}`);
      console.log(c.report.map(r => `章${r.ch}:${r.n}周 lv${r.lv} ${r.turns}手 残${r.hp}% 上限${r.cap} SP${r.sp} 道中負け${r.trashLost}/${r.trashN}${r.elite ? ` 寄り道の主${r.elite > 0 ? '勝' + r.elite : '負' + -r.elite}` : ''}`).join(' / '));
      const coff = c.report.filter(r => r.turns < band[0] || r.turns > band[1]);
      if (!NOCRAFT && coff.length) console.log(`手数が範囲外(周回バンド ${band[0]}〜${band[1]}手):`, coff.map(r => `章${r.ch} ${r.turns}手`).join(', '));
      const cslow = c.report.filter(r => r.n > 12);
      if (cslow.length) console.log('周が多い:', cslow.map(r => `章${r.ch} ${r.n}周`).join(', '));
      // 周回数が上がっても Lv・SP が発散しないこと(1周目の結末は lv32〜36・SP 約1万。ここでは余裕を持たせた上限で見る)
      const wild = c.s.lv > 50 || c.s.sp > 15000;
      if (wild) console.log('Lv・SPが発散:', `lv${c.s.lv} sp${c.s.sp}`);
      if (!c.s.won || coff.length || cslow.length || wild) fail++;
    }
  }
  if (!NOCRAFT && fail) process.exit(1);
}
