// field.js — 2Dの探索地図。歩く・走る・採る・敵にぶつかる・出入口と仕掛けと旅の灯柱。
// 座標はマス単位の小数(中心が +0.5)。当たりはマスで判定し、動きはなめらかにする。
import { drawLandmark, landmarkSpots } from './landmark.js';
import { AREAS, CHAPTERS, OBSTACLES } from './world.js';
import { ENEMIES } from './data.js';
import { TOOL_FOR, rollWeather, eliteTierName, eliteTierOf, hasGood } from './game.js';
import { tileAt, isNode, isObstacle, walkable, findPath, terrainOf } from './path.js';
import { drawHero, newHero, poseLen } from './hero.js';
import { drawGateFloor, drawGateWall, drawGateSky } from './gateart.js';
import { emit, stepParticles, drawParticles } from './particles.js';
import { propAt, decorateGround } from './props.js';
import { drawTraveler, drawCraft } from './traverse.js';
import { drawPiece, decorateSet, drawAir, drawStairs } from './setpieces.js';
import { drawWaterfall, drawCliff, drawChannels, drawTank, drawSkyRims } from './features.js';
import { GATE_KIND, GOAL_TEXT, LEVERS } from './gates.js';
import { iconURL } from './art.js';
import { RECIPES } from './data.js';
import { drawEnemy } from './foes.js';
import { paintGround, clump, hash, tone } from './ground.js';
import { fill, line, grad, oval, star, glow, sin, cos, abs, min, max, floor, round, PI, TAU, hypot } from './draw.js';

export const T = 48;
const NODE = { b: 'bush', t: 'tree', r: 'rock', w: 'water' };

const THEMES = {
  meadow: { ground: '#8fc963', light: '#a4d874', dark: '#7bb553', path: '#e8d29c', edge: '#c9ad74', water: '#5ab6e0', shore: '#e6d8a8', leaf: ['#4d9a4c', '#62ae50', '#3f8a48'], trunk: '#7a5230', tree: 'round', deco: 'flower', air: 'pollen' },
  hill: { ground: '#a9cf68', light: '#c0de7a', dark: '#93bb55', path: '#e9d39a', edge: '#c8a96e', water: '#5cb8de', shore: '#ddd09a', leaf: ['#5f9f42', '#78b34c', '#d9a23c'], trunk: '#8a5c36', tree: 'round', deco: 'flower', air: 'pollen' },
  forest: { ground: '#4e8c66', light: '#5ea173', dark: '#3f7656', path: '#a9ae86', edge: '#7d8462', water: '#3d8f9a', shore: '#7fa283', leaf: ['#1f5c4c', '#2b7056', '#17493f'], trunk: '#4a3a32', tree: 'tall', deco: 'shroom', air: 'firefly' },
  lake: { ground: '#86c27a', light: '#9bd28b', dark: '#70ac68', path: '#e4d6a6', edge: '#c3b07c', water: '#3fa2d8', shore: '#efe2b4', leaf: ['#5aa86a', '#79bd78', '#3f8f60'], trunk: '#7a5a3a', tree: 'willow', deco: 'reed', air: 'mist' },
  mine: { ground: '#7a6660', light: '#8e7970', dark: '#64524e', path: '#b09480', edge: '#86705c', water: '#347a9a', shore: '#9a8874', leaf: ['#6a5250', '#7a625a', '#5a4442'], trunk: '#3a2a28', tree: 'spire', wall: '#7a6478', deco: 'gem', air: 'dust' },
  desert: { ground: '#e2c27e', light: '#efd596', dark: '#cfa965', path: '#f3e0ae', edge: '#d9b979', water: '#3fb3c4', shore: '#b8c878', leaf: ['#6f9a4a', '#86ad56', '#5c863e'], trunk: '#a57a48', tree: 'palm', deco: 'bone', air: 'sand' },
  glass: { ground: '#9fd0c8', light: '#b9e2da', dark: '#86bab6', path: '#e8f4f2', edge: '#b4d6d6', water: '#6ab8e8', shore: '#d8eef0', leaf: ['#7ad0d8', '#a8b8f0', '#e0a8e0'], trunk: '#8aa0b8', tree: 'crystal', deco: 'gem', air: 'spark' },
  snow: { ground: '#e4eef6', light: '#f7fbff', dark: '#c8d8e8', path: '#cdd9e6', edge: '#a9bcd2', water: '#4f9ac8', shore: '#ffffff', leaf: ['#3f6f68', '#4f8478', '#35605e'], trunk: '#5a4438', tree: 'pine', deco: 'drift', air: 'snow' },
  volcano: { ground: '#5e4a4e', light: '#705a5a', dark: '#4a383e', path: '#8f7268', edge: '#6a524c', water: '#e8641e', shore: '#3a2a30', leaf: ['#3a2a2e', '#4a3438', '#2e2024'], trunk: '#241a1c', tree: 'dead', wall: '#70505a', deco: 'ember', air: 'ember' },
  tower: { ground: '#4a4a88', light: '#59599c', dark: '#3b3b72', path: '#9a96c8', edge: '#6e6aa4', water: '#2a2a78', shore: '#b0a8e0', leaf: ['#2a2a60', '#3a3a78', '#20204c'], trunk: '#20204a', tree: 'lamp', wall: '#56529a', deco: 'star', air: 'star' },
};
// 寄り道の地方だけの色と物
for (const [look, base, over] of [
  ['stars', 'meadow', { ground: '#5f86a8', light: '#7aa4bc', dark: '#476a94', path: '#d8d0e8', edge: '#9a90bc', water: '#4a6ac8', shore: '#c8c0e8', leaf: ['#3f6a90', '#5080a0', '#6a5a9a'], air: 'star' }],
  ['wreck', 'lake', { ground: '#ecd9a4', light: '#f8eac0', dark: '#d6bd86', path: '#d4b684', edge: '#b49468', water: '#1e7cb4', shore: '#fff0c8', leaf: ['#4f9a58', '#68b068', '#3f8450'], tree: 'palm', deco: 'shell' }],
  ['fossil', 'desert', { ground: '#c6ab86', light: '#dac29c', dark: '#a88c6c', path: '#e8dcc0', edge: '#b09878', water: '#5a9a90', shore: '#a8a478' }],
  ['mirage', 'desert', { ground: '#e0ac96', light: '#f0c4aa', dark: '#c48e80', path: '#f8e4c8', edge: '#cc9c80', water: '#5ac8d0', shore: '#f0dcc0', leaf: ['#4f9a80', '#68b090', '#3f8470'] }],
  ['bamboo', 'forest', { ground: '#6a9c5a', light: '#84b46c', dark: '#52804a', path: '#cabf94', edge: '#968a64', leaf: ['#7aa848', '#94bc54', '#689440'], tree: 'bamboo', air: 'firefly' }],
  ['onsen', 'snow', { water: '#56bcb4', shore: '#a89a94', path: '#d8ccc4', edge: '#a89890' }],
  ['root', 'mine', { ground: '#526048', light: '#667654', dark: '#404a3a', path: '#96806a', edge: '#6e5a48', water: '#3a8a80', leaf: ['#3f7a4a', '#569056', '#2f6440'], trunk: '#6a4a34', tree: 'tall', deco: 'shroom', air: 'firefly' }],
  ['fairy', 'forest', { ground: '#7cc490', light: '#9cdca8', dark: '#62ac7c', path: '#f8e4f0', edge: '#d0b0cc', water: '#6ac8e8', shore: '#ffe8f8', leaf: ['#e890c8', '#b898f0', '#68c8b0'], trunk: '#8a6a7a', air: 'firefly' }],
  ['abyss', 'mine', { ground: '#4a4858', light: '#5c5a70', dark: '#383646', path: '#6a6878', edge: '#504e62', water: '#1c3858', shore: '#5a5868', wall: '#4c4a66', air: 'dust' }],
  ['cloud', 'glass', { ground: '#a8d89a', light: '#c4eab0', dark: '#88bc86', path: '#f4ecd8', edge: '#ccc0a4', water: '#4a8ae0', shore: '#9a7a68', leaf: ['#72c090', '#8ad0a0', '#e8b0d0'], tree: 'round', deco: 'flower' }],
  ['skyway', 'glass', { ground: '#eef2ff', light: '#ffffff', dark: '#d4dcf8', path: '#fff4cc', edge: '#e0cc90', water: '#5a9ae8', shore: '#ffffff', leaf: ['#72c090', '#8ad0a0', '#e8b0d0'], tree: 'round', deco: 'drift', air: 'spark' }],
]) THEMES[look] = { ...THEMES[base], ...over };
export const gateOf = areaId => AREAS[areaId].gate;
/** 関門が開く場面(コマ): カメラが寄る → 品が飛ぶ → 閃光 → 景色が変わる → 見せる → 戻る */
const CUT = { fly: 40, burst: 92, done: 232, hold: 268, end: 310 };
/** 身につけて通る関門は、通ってみせる分だけ長く映す */
const DEMO = 90;
const span = (k, a, b) => Math.max(0, Math.min(1, (k - a) / (b - a)));
const smooth = t => t * t * (3 - 2 * t);
const keyIcons = {};
const keyIcon = key => (keyIcons[key] ||= Object.assign(new Image(), { src: iconURL(RECIPES[key].icon, RECIPES[key].color) }));

export class Field {
  /** hooks: state(), open(), onGather(area,type,useTool)->items, onEnemy(ids, ent), onExit(exit), onAtelier(), onPillar(), onBlocked(gateKey), onObstacle(area, tile), onDupPot() */
  constructor(hooks) { this.hooks = hooks; this.hero = newHero(); this.f = 0; this.fx = []; this.used = {}; this.ax = 0; this.ay = 0; this.run = false; this.path = []; this.sparks = []; this.shake = 0; this.flash = []; }

  stop() { this.ax = this.ay = 0; this.run = false; this.path = []; this.target = null; }

  /** entry = 出入口の名前('west' など)、'pillar' で灯柱、省略は記録の位置 */
  enter(areaId, entry) {
    const a = AREAS[areaId], s = this.hooks.state(); this.area = areaId; this.W = a.map[0].length; this.H = a.map.length;
    const open = this.hooks.open(), free = (x, y) => walkable(areaId, x, y, open) && !isNode(tileAt(areaId, x, y)) && tileAt(areaId, x, y) !== '>';
    const beside = (x, y) => [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).find(p => free(...p));
    const find = c => { for (let y = 0; y < this.H; y++) { const x = a.map[y].indexOf(c); if (x >= 0) return [x, y]; } return null; };
    let pos = null, dir = 'down';
    const exit = a.exits.find(e => e.id === entry);
    if (exit) { pos = beside(exit.x, exit.y); dir = { west: 'right', east: 'left', north: 'down', south: 'up' }[exit.id] || 'down'; }
    else if (entry !== 'pillar' && s.pos && free(...s.pos)) pos = s.pos;
    if (!pos) { const p = find('P'); pos = (p && beside(...p)) || (a.exits[0] && beside(a.exits[0].x, a.exits[0].y)) || [4, 5]; }
    this.cx = pos[0] + 0.5; this.cy = pos[1] + 0.5; this.dir = dir; this.pose = null; this.moving = false; this.stop(); this.bumped = false;
    s.area = areaId; s.pos = pos.slice(); s.visited[areaId] = true;
    if (s.weatherArea !== areaId) { s.weather = rollWeather(); s.weatherArea = areaId; }
    this.used = {}; this.fx = []; this.sparks = []; this.shake = 0; this.flash = []; this.cut = null; this.enterF = this.f;
    // 関門の場所と、地図の中の仕掛け(灯籠・鳴り石・レバー・番人の立つ所)
    this.devices = []; this.gate = null;
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      const c = a.map[y][x];
      if (c === 'D' || c === 'M') this.devices.push({ x, y, c });
      if (c === 'G' && !this.gate) this.gate = { key: a.gate, X: x * T, Y: y * T, W: T * 2, H: T * 2, done: {}, tick: 0 };
    }
    this.spawn(); this.ground = null;
  }
  deviceAt(x, y) { return this.devices.findIndex(d => d.x === x && d.y === y); }

  spawn() {
    const a = AREAS[this.area], s = this.hooks.state(); this.enemies = [];
    let n = 0;
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      const c = a.map[y][x], base = { x: x + 0.5, y: y + 0.5, hx: x + 0.5, hy: y + 0.5, tx: x + 0.5, ty: y + 0.5, seed: x * 7 + y * 13, moving: false, lean: 0 };
      if (c === 'E' && a.enemies.length) { const ids = a.enemies[(n++ + floor(Math.random() * a.enemies.length)) % a.enemies.length]; this.enemies.push({ ...base, ids, wait: 30 + n * 23 % 120, cool: 90 }); }
      // 主は一度倒すと消えるが、章が進んだあと(または結末のあと)は再戦として現れる
      if (c === 'B' && a.boss) {
        const idx = CHAPTERS.findIndex(ch => ch.boss === a.boss);
        // 章の主は、話しかける(調べる)まで襲ってこない。素通りして先へ行ける
        if (idx >= 0) this.enemies.push({ ...base, ids: [a.boss], wait: 1e9, boss: true, chief: true, cool: 30, rematch: s.cleared[a.boss] ? (s.rematch?.[a.boss] || 0) + 1 : 0 });
      }
      // 風の番人: 三組をしずめると砂嵐がやむ
      if (c === 'M' && GATE_KIND[a.gate] === 'guards' && !s.gates?.[a.gate]) {
        const i = this.deviceAt(x, y);
        if (!(s.gateProg?.[a.gate] || []).includes(i)) this.enemies.push({ ...base, ids: a.enemies[(i + 3) % a.enemies.length], wait: 1e9, guard: i, cool: 60 });
      }
      if (c === 'B' && a.elite) this.enemies.push({ ...base, ids: [a.elite], wait: 1e9, boss: true, cool: 30, rematch: s.eliteWins?.[a.elite] || 0 });
    }
  }

  get tile() { return [floor(this.cx), floor(this.cy)]; }
  remove(ent) { this.enemies = this.enemies.filter(e => e !== ent); }
  /** 逃げた・負けたあと、すぐにまたぶつからないように */
  stun(ent) { if (ent) ent.cool = 200; }

  /** 画面を押した所へ歩く */
  clickTile(tx, ty) {
    if (this.cut) return this.skipCut();
    if (this.pose) return;
    const chief = this.enemies.find(e => e.chief && abs(e.x - tx - 0.5) < 1.2 && ty + 0.5 - e.y < 1 && e.y - ty - 0.5 < 2.2);
    if (chief) {
      const p = findPath(this.area, ...this.tile, floor(chief.x), floor(chief.y), this.hooks.open());
      if (hypot(chief.x - this.cx, chief.y - this.cy) < 1.9) { this.stop(); this.face(chief.x - this.cx, chief.y - this.cy); this.hooks.onBoss(chief); }
      else if (p) this.path = p.slice(0, -1).map(([a, b]) => [a + 0.5, b + 0.5]);
      return;
    }
    const [x, y] = this.tile, c = tileAt(this.area, tx, ty);
    const p = findPath(this.area, x, y, tx, ty, this.hooks.open());
    if (p) { this.path = p.map(([a, b]) => [a + 0.5, b + 0.5]); this.target = isNode(c) || 'hHPGCUDQY'.includes(c) || isObstacle(c) ? [tx, ty] : null; }
  }

  /** 調べられるもの。向いている先を優先する */
  near() {
    const d = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[this.dir], [x, y] = this.tile;
    const list = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X = x + dx, Y = y + dy, c = tileAt(this.area, X, Y);
      if (!(isNode(c) || 'hPGCUDQY'.includes(c) || isObstacle(c))) continue;
      if ((c === 'D' || c === 'Q') && this.hooks.open()[gateOf(this.area)]) continue;
      if (isObstacle(c) && this.cleared(c, this.hooks.open())) continue;
      if (c === 'C' && this.hooks.state().chests[this.area + ':' + X + ',' + Y]) continue;
      if (isNode(c) && this.used[X + ',' + Y]) continue;
      if (c === 'G' && this.hooks.open()[gateOf(this.area)]) continue;
      const dist = hypot(X + 0.5 - this.cx - d[0] * 0.5, Y + 0.5 - this.cy - d[1] * 0.5);
      if (dist < 1.35 || hypot(X + 0.5 - this.cx, Y + 0.5 - this.cy) < 1.2) list.push({ x: X, y: Y, c, dist });
    }
    const best = list.sort((a, b) => a.dist - b.dist)[0];
    if (best) return best;
    const chief = this.enemies.find(e => e.chief && hypot(e.x - this.cx, e.y - this.cy) < 1.9);
    return chief ? { x: floor(chief.x), y: floor(chief.y), chief } : null;
  }
  interact() { if (this.cut) return this.skipCut(); if (this.pose) return; const n = this.near(); if (!n) return; if (n.chief) { this.stop(); this.face(n.chief.x - this.cx, n.chief.y - this.cy); this.hooks.onBoss(n.chief); } else this.use(n.x, n.y); }

  face(dx, dy) { if (abs(dx) > abs(dy) * 1.05) this.dir = dx > 0 ? 'right' : 'left'; else if (abs(dy) > 0.001) this.dir = dy > 0 ? 'down' : 'up'; }

  use(x, y) {
    const c = tileAt(this.area, x, y);
    this.face(x + 0.5 - this.cx, y + 0.5 - this.cy); this.stop();
    if (isNode(c)) {
      if (this.used[x + ',' + y]) return;
      const s = this.hooks.state(), type = NODE[c], tool = !!s.tools[TOOL_FOR[type]];
      const name = tool ? TOOL_FOR[type] : 'pick';
      this.pose = { name, t: 0, len: poseLen(name), at: [x, y], type, tool };
    } else if (c === 'h' || c === 'H') this.hooks.onAtelier();
    else if (c === 'P') this.hooks.onPillar();
    else if (c === 'U') this.hooks.onDupPot();
    else if (c === 'Y') this.hooks.onHollow();
    else if (c === 'Q') this.hooks.onSign(gateOf(this.area));
    else if (c === 'D') {
      const i = this.deviceAt(x, y); this.flash[i] = 40;
      emit(this.sparks, 'twinkle', x * T + T / 2, y * T + 4, 8, { speed: 2, color: '#fff2a0', size: 5, life: 34 });
      this.hooks.onDevice(gateOf(this.area), i);
    }
    else if (c === 'C') { if (!this.hooks.state().chests[this.area + ':' + x + ',' + y]) this.hooks.onChest(this.area, this.area + ':' + x + ',' + y); }
    else if (c === 'G' && !this.hooks.open()[gateOf(this.area)]) this.hooks.onBlocked(gateOf(this.area));
    else if (isObstacle(c) && !this.cleared(c, this.hooks.open())) this.hooks.onObstacle(this.area, c, x, y);
  }

  free(x, y, open) {
    const c = tileAt(this.area, floor(x), floor(y));
    return walkable(this.area, floor(x), floor(y), open) && !isNode(c);
  }
  /** 体の幅を持って動く。当たった軸は止め、角はすべって抜ける */
  move(dx, dy, open) {
    const rx = 0.27, ry = 0.18;
    const ok = (x, y) => this.free(x - rx, y - ry, open) && this.free(x + rx, y - ry, open) && this.free(x - rx, y + ry, open) && this.free(x + rx, y + ry, open);
    const ox = this.cx, oy = this.cy;
    if (dx && ok(this.cx + dx, this.cy)) this.cx += dx;
    if (dy && ok(this.cx, this.cy + dy)) this.cy += dy;
    if (this.cx === ox && this.cy === oy) {
      // 角に引っかかったら、通れる側へ寄せる
      for (const k of [0.34, -0.34]) {
        if (dx && !dy && ok(this.cx + dx, this.cy + k)) { this.cy += Math.sign(k) * abs(dx); break; }
        if (dy && !dx && ok(this.cx + k, this.cy + dy)) { this.cx += Math.sign(k) * abs(dy); break; }
      }
    }
    return this.cx !== ox || this.cy !== oy;
  }

  update() {
    this.f++;
    for (const p of this.fx) p.t++;
    this.fx = this.fx.filter(p => p.t < p.life);
    stepParticles(this.sparks);
    if (this.shake > 0) this.shake *= 0.92;
    for (let i = 0; i < this.flash.length; i++) if (this.flash[i] > 0) this.flash[i]--;
    if (this.cut) return this.updateCut();
    if (this.gate && !this.pose && this.f - this.enterF > 45 && this.hooks.pending(this.gate.key)) { this.startCut(); return; }
    const open = this.hooks.open();
    this.moving = false;
    if (!this.ax && !this.ay) this.bumped = false;
    if (this.pose) {
      const p = this.pose; p.t++;
      if (p.t === floor(p.len * 0.6)) {
        const items = this.hooks.onGather(this.area, p.type, p.tool, !!AREAS[this.area].soft?.includes(p.at.join()));
        this.used[p.at[0] + ',' + p.at[1]] = true;
        const gx = p.at[0] * T + T / 2, gy = p.at[1] * T + T / 2;
        emit(this.sparks, 'twinkle', gx, gy, 14, { speed: 3.4, color: ['#fff6b0', '#ffffff'], size: 6, life: 36 });
        emit(this.sparks, { bush: 'petal', tree: 'chip', rock: 'shard', water: 'drop' }[p.type], gx, gy, 10, { speed: 3.6, lift: 2.4, color: { bush: '#8ad06a', tree: '#c89058', rock: '#b8b0c0', water: '#d0f0ff' }[p.type], size: 5, life: 40 });
        items.forEach((it, i) => this.fx.push({ t: -i * 9, life: 80, x: p.at[0] + 0.5, y: p.at[1] + 0.3, item: it }));
      }
      if (p.t >= p.len) this.pose = null;
    } else {
      const speed = this.run ? 0.135 : 0.078;
      let ax = this.ax, ay = this.ay;
      if (ax || ay) { this.path = []; this.target = null; const l = hypot(ax, ay); if (l > 1) { ax /= l; ay /= l; } }
      else if (this.path.length) {
        const [tx, ty] = this.path[0], dx = tx - this.cx, dy = ty - this.cy, d = hypot(dx, dy);
        if (d < speed) { this.path.shift(); this.cx = tx; this.cy = ty; this.moving = true; }
        else { ax = dx / d; ay = dy / d; }
      } else if (this.target) { const [tx, ty] = this.target; this.target = null; this.use(tx, ty); }
      if (ax || ay) {
        this.face(ax, ay);
        this.moving = this.move(ax * speed, ay * speed, open);
        // 閉じた仕掛けに押し当たった
        const fx = floor(this.cx + ax * 0.5), fy = floor(this.cy + ay * 0.4);
        if (!this.moving && tileAt(this.area, fx, fy) === 'G' && !open[gateOf(this.area)] && !this.bumped) { this.bumped = true; this.stop(); this.hooks.onBlocked(gateOf(this.area)); return; }
        const ob = tileAt(this.area, fx, fy);
        if (!this.moving && isObstacle(ob) && !this.cleared(ob, open) && !this.bumped) { this.bumped = true; this.stop(); this.hooks.onObstacle(this.area, ob, fx, fy); return; }
      }
      const [x, y] = this.tile, s = this.hooks.state(); if (tileAt(this.area, x, y) === '>') { const e = AREAS[this.area].exits.find(k => k.x === x && k.y === y); if (e) { this.hooks.onExit(e); return; } }
      s.pos = [x, y];
      if (this.moving && this.f % (this.run ? 11 : 18) === 0) this.hooks.onStep?.(tileAt(this.area, x, y));
      if (this.moving && this.run && this.f % 7 === 0) this.fx.push({ t: 0, life: 26, x: this.cx, y: this.cy + 0.2, dust: true });
    }
    this.updateEnemies();
  }

  // ---------- 通り方 ----------
  cleared(c, open) { return !!(open['o:' + this.area] || (c === 'F' && open['o:+air'])); }
  byItem(q) { return !this.hooks.state().gates?.[q.key]; }
  /** 身につけて通る関門の装い(地形が変わる関門は null) */
  worn(q) {
    const item = this.byItem(q);
    return q.key === 'boots' ? 'boots' : q.key === 'raft' ? item ? 'board' : 'raft' : q.key === 'veil' && item ? 'canopy' : q.key === 'charmfire' && item ? 'ward' : null;
  }
  /** いまユノがまとうもの。水・溶岩・空は、どの地図でも足もとの地形で決まる */
  gearNow(open) {
    const q = this.gate, [x, y] = this.tile, c = tileAt(this.area, x, y), key = c === 'G' ? gateOf(this.area) : null;
    const t = key === 'raft' ? 'water' : key === 'boots' ? 'lava' : terrainOf(this.area, c);
    if (t === 'water') return open['o:+water'] ? 'board' : key ? 'raft' : null;
    if (t === 'lava') return 'boots';
    if (t === 'air') return 'float';
    if (q && open[q.key]) {
      const dx = this.cx - q.X / T, dy = this.cy - q.Y / T, gear = this.worn(q);
      if (gear === 'canopy' && dx > -2) return gear;
      if (gear === 'ward' && dx > -1.4 && dx < 3.4 && dy > -2 && dy < 4) return gear;
    }
    return c === 'V' ? 'climb' : c === 'F' ? 'float' : null;
  }
  /** 開く場面で、装いを着けて通ってみせる姿(地図の座標)。出ていなければ null */
  demo() {
    const c = this.cut, q = this.gate;
    if (!c || !q || !this.worn(q) || c.t < CUT.done || c.t > CUT.hold + DEMO) return null;
    const u = smooth(span(c.t, CUT.done + 6, CUT.hold + DEMO - 6));
    return { x: q.X + T * (-0.8 + 3.6 * u), y: q.Y + T * 1.25 + 14, gear: this.worn(q), walking: u > 0 && u < 1 };
  }
  /** 筏や舟板の置き場所: 乗っているあいだは足もと、ほかは近いほうの岸 */
  mooring(q, gear, d) {
    const clampX = x => max(q.X + T * 0.6, min(q.X + T * 1.4, x));
    if (d) return { x: clampX(d.x), y: d.y - 14, moving: d.walking };
    if (gear === 'raft') return { x: clampX(this.cx * T), y: this.cy * T + 8, moving: this.moving };
    return { x: this.cx * T < q.X + T ? q.X + T * 0.6 : q.X + T * 1.4, y: q.Y + T * 1.1, moving: false };
  }

  // ---------- 関門が開く場面 ----------
  startCut() { this.stop(); this.moving = false; const q = this.gate; q.done = {}; q.tick = 0; q.byItem = this.byItem(q); this.cut = { t: 0 }; this.ghost = newHero(); this.face(q.X + T - this.cx * T, q.Y + T - this.cy * T); this.hooks.onCutscene(q.key, 'start'); }
  skipCut() { if (this.cut && this.cut.t < CUT.done) { this.cut.t = CUT.done - 1; this.sparks = []; this.ghost = newHero(); } }
  updateCut() {
    const c = this.cut, q = this.gate, gx = q.X + T, gy = q.Y + T; c.t++; q.tick++;
    this.moving = false;
    const [tx, ty] = this.flyTarget(q), extra = this.worn(q) ? DEMO : 0;
    if (c.t > CUT.fly && c.t < CUT.burst) {
      const u = span(c.t, CUT.fly, CUT.burst);
      if (q.byItem) { const [x, y] = this.flyPos(u); emit(this.sparks, 'mote', x, y, 2, { speed: 0.8, color: ['#fff2a0', '#c8e8ff'], size: 4, life: 30 }); }
      // 仕掛けで開けたときは、仕掛けから関門へ力が集まる
      else for (const d of this.devices) { const k = (u * 2 + d.x * 0.13) % 1, x0 = d.x * T + T / 2, y0 = d.y * T + 6; emit(this.sparks, 'mote', x0 + (tx - x0) * k, y0 + (ty - y0) * k - sin(k * PI) * 70, 1, { speed: 0.6, color: ['#fff2a0', '#c8ffe8'], size: 5, life: 26 }); }
      if (c.t > CUT.burst - 24) { const a = Math.random() * TAU; emit(this.sparks, 'spark', tx + cos(a) * 90, ty + sin(a) * 90, 2, { angle: a + PI, spread: 0.1, speed: 6, gravity: 0, color: '#fff0a0', size: 4, life: 18 }); }
    }
    if (c.t === CUT.burst) {
      this.shake = 13;
      emit(this.sparks, 'ring', tx, ty, 3, { speed: 0, size: 12, color: '#fff6c0', life: 38, delay: 14 });
      emit(this.sparks, 'spark', tx, ty, 44, { speed: 9, color: ['#fff6c0', '#ffd060', '#ffffff'], size: 5, life: 46 });
      emit(this.sparks, 'twinkle', tx, ty, 26, { speed: 5, color: ['#ffffff', '#c8e8ff'], size: 8, life: 70 });
      this.hooks.onCutscene(q.key, 'burst');
    }
    if (c.t > CUT.burst && c.t < CUT.done && c.t % 22 === 0) this.shake = Math.max(this.shake, 3);
    if (c.t === CUT.done) {
      emit(this.sparks, 'twinkle', gx, gy - 20, 40, { w: 90, h: 70, speed: 2, lift: 1, color: ['#fff6b0', '#ffffff'], size: 8, life: 80, delay: 30 });
      this.hooks.onCutscene(q.key, 'done');
    }
    if (c.t >= CUT.end + extra) { this.cut = null; this.hooks.onCutscene(q.key, 'end'); }
  }
  /** 品や力が向かう先 */
  flyTarget(q) {
    const by = q.Y + q.H, cx = q.X + T;
    if (q.byItem && this.worn(q)) return [this.cx * T, this.cy * T - 26];
    const dy = { lantern: -108, bell: -168, ember: -14, starkey: -88, charmfire: -50, veil: -90 }[q.key];
    return [cx, dy != null ? by + dy : q.Y + T];
  }
  /** 鍵の品の飛ぶ道すじ: 身につける品はユノへ降り、ほかは手もとから関門へ */
  flyPos(u) {
    const q = this.gate, [x1, y1] = this.flyTarget(q), k = smooth(u);
    if (this.worn(q)) return [x1 + sin(k * PI * 3) * 26 * (1 - k), y1 - 150 * (1 - k)];
    const x0 = this.cx * T, y0 = this.cy * T - 50;
    return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - sin(u * PI) * 130];
  }

  updateEnemies() {
    for (const e of this.enemies) {
      e.moving = false;
      if (e.cool > 0) e.cool--;
      const pd = hypot(e.x - this.cx, e.y - this.cy);
      if (!e.boss && e.guard == null && !this.pose) {
        const chase = pd < 3.6 && !e.cool;
        if (chase) { e.tx = this.cx; e.ty = this.cy; }
        else if (--e.wait <= 0) { e.wait = 90 + floor(Math.random() * 120); e.tx = e.hx + (Math.random() * 4 - 2); e.ty = e.hy + (Math.random() * 3 - 1.5); }
        const dx = e.tx - e.x, dy = e.ty - e.y, d = hypot(dx, dy), v = chase ? 0.038 : 0.018;
        if (d > 0.06) {
          const ok = (x, y) => { const c = tileAt(this.area, floor(x), floor(y)); return ',.E'.includes(c); };
          const nx = e.x + dx / d * v, ny = e.y + dy / d * v; let moved = false;
          if (ok(nx + Math.sign(dx) * 0.2, e.y)) { e.x = nx; moved = true; }
          if (ok(e.x, ny + Math.sign(dy) * 0.2)) { e.y = ny; moved = true; }
          e.moving = moved; e.lean += ((moved ? dx / d : 0) - e.lean) * 0.1;
          if (!moved) { e.tx = e.x; e.ty = e.y; }
        } else e.lean *= 0.9;
      }
      if (!this.pose && !e.cool && !e.chief && pd < (e.boss ? 1.3 : e.guard != null ? 1 : 0.72)) { this.stop(); this.hooks.onEnemy(e.ids, e); return; }
    }
  }

  // ---------- 灯りのない洞穴 ----------
  /** カンテラがなければ足もとしか見えない。敵の目と、天井から差す光だけは遠くからも分かる */
  drawDark(g, view, cw, ch) {
    const a = AREAS[this.area], f = this.f, lit = hasGood(this.hooks.state(), 'starlantern'), X = this.cx * T, Y = this.cy * T - 20;
    const flick = sin(f * 0.07) * 4, r = lit ? 560 : 104 + flick, rg = g.createRadialGradient(X, Y, lit ? 200 : 34, X, Y, r);
    rg.addColorStop(0, 'rgba(4,2,12,0)'); rg.addColorStop(0.7, lit ? 'rgba(4,2,12,0.22)' : 'rgba(4,2,12,0.8)'); rg.addColorStop(1, lit ? 'rgba(4,2,12,0.6)' : 'rgba(4,2,12,0.985)');
    g.fillStyle = rg; g.fillRect(view[0], view[1], cw, ch);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const k of a.soft || []) {
      const [x, y] = k.split(',').map(Number), px = x * T + T / 2, py = y * T + T - 6, used = this.used[k];
      g.beginPath(); g.moveTo(px - 10, py - 260); g.lineTo(px + 10, py - 260); g.lineTo(px + 40, py); g.lineTo(px - 40, py); g.closePath();
      fill(g, grad(g, 0, py - 260, 0, py, 0, 'rgba(255,240,190,0)', 1, `rgba(255,240,190,${used ? 0.12 : 0.28 + sin(f * 0.03 + x) * 0.05})`));
      glow(g, px, py - 14, 54, '#ffe8a0', used ? 0.2 : 0.55);
      for (let i = 0; i < 4; i++) { const u = (f * 0.004 + i / 4) % 1; oval(g, px + sin(u * 7 + i) * 22, py - 150 + u * 150, 2); fill(g, `rgba(255,245,210,${sin(u * PI)})`); }
    }
    g.restore();
  }

  // ---------- 地面(一度だけ描く) ----------
  buildGround() { this.ground = this.paintArea(this.area); }
  paintArea(id) {
    const a = AREAS[id], look = a.look || a.theme;
    const wet = a.gate === 'plank' || a.gate === 'raft' || a.gate === 'boots', rows = wet ? a.map.map(r => r.replace(/G/g, '~')) : a.map;
    const map = rows.map(r => r.replace(/[NK]/g, ',').replace(/[IZWLO]/g, '~').replace(/[RVFXDMQY]/g, ',')), seed = a.map.join('').length % 97 + id.length * 17;
    // 貝がらの入り江は、水ぎわを砂浜にして描く
    const beach = id !== 'r2m3' ? map : map.map((r, y) => [...r].map((c, x) => (c === ',' && [-1, 0, 1].some(v => [-1, 0, 1].some(u => map[y + v]?.[x + u] === '~')) ? '.' : c)).join(''));
    const ground = paintGround(beach, THEMES[look], look, T, seed), gg = ground.getContext('2d');
    decorateGround(gg, rows, look, T, seed);
    // 雲の海は浮き島の切れ目: 手前からのぞくと、向こう岸の崖の断面が見える
    if (look === 'cloud') drawSkyRims(gg, a.map, T);
    // 雲の上では、地上の絵を下に透かす
    decorateSet(gg, a, T, look === 'skyway' ? this.paintArea('s7m0') : null);
    return ground;
  }

  draw(g, cw, ch) {
    if (!this.ground) this.buildGround();
    const a = AREAS[this.area], look = a.look || a.theme, th = THEMES[look], f = this.f, open = this.hooks.open(), map = a.map;
    const mw = this.W * T, mh = this.H * T;
    const camX = round(mw <= cw ? (mw - cw) / 2 : max(0, min(mw - cw, this.cx * T - cw / 2)));
    const camY = round(mh <= ch ? (mh - ch) / 2 : max(-40, min(mh - ch, this.cy * T - ch / 2 - 20)));
    // 開く場面では、カメラを関門へ寄せて戻す
    const q = this.gate, cut = this.cut;
    let cx = camX, cy = camY;
    if (cut) {
      const worn = this.worn(q), hold = CUT.hold + (worn ? DEMO : 0), go = worn && q.byItem ? span(cut.t, CUT.burst + 30, CUT.done - 20) : span(cut.t, 0, CUT.fly);
      const k = smooth(go) * (1 - smooth(span(cut.t, hold, hold + CUT.end - CUT.hold)));
      const tx = mw <= cw ? camX : max(0, min(mw - cw, q.X + T - cw / 2)), ty = mh <= ch ? camY : max(-40, min(mh - ch, q.Y + T - ch / 2 - 20));
      cx = round(camX + (tx - camX) * k); cy = round(camY + (ty - camY) * k);
    }
    if (this.shake > 0.5) { cx += round((Math.random() - 0.5) * this.shake * 1.6); cy += round((Math.random() - 0.5) * this.shake * 1.2); }
    const view = [cx, cy];
    this.cam = view;
    g.fillStyle = '#1a1430'; g.fillRect(0, 0, cw, ch);
    g.save(); g.translate(-view[0], -view[1]); g.drawImage(this.ground, 0, 0);
    const items = [], x0 = max(0, floor(view[0] / T) - 1), x1 = min(this.W, floor((view[0] + cw) / T) + 2), y0 = max(0, floor(view[1] / T) - 1), y1 = min(this.H, floor((view[1] + ch) / T) + 3);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (map[y][x] === 'Z' || (map[y][x] === 'G' && a.gate === 'boots')) this.drawLava(g, x, y);
    // 関門: 開き具合 p(0 = 閉じている、1 = 開いた)
    let p = 0, d = null, gear = this.gearNow(open);
    if (q) {
      p = cut ? span(cut.t, CUT.burst, CUT.done) : open[q.key] ? 1 : 0;
      if (q.key === 'charmfire') { const s = this.hooks.state(); q.lit = !s.gates?.[q.key] && s.gateProg?.[q.key] || [1, 1, 1, 1]; }
      q.byItem = this.byItem(q); d = this.demo();
      const fxList = cut ? this.sparks : null;
      drawGateFloor(g, q, p, f, fxList);
      // 組んだ筏は湖に残る。舟板は持ち歩くので、場面で見せるときだけ
      if (q.key === 'raft' && p > 0 && (d || !this.byItem(q))) { const m = this.mooring(q, gear, d); drawCraft(g, m.x, m.y, this.byItem(q) ? 'board' : 'raft', f, span(p, 0.05, 0.9), m.moving); }
      // 護符でくぐるときは、炎をユノのうしろに描く
      items.push({ y: gear === 'ward' || d?.gear === 'ward' ? q.Y - 1 : q.Y + 14, d: () => drawGateWall(g, q, p, f, fxList) });
      if (d) items.push({ y: d.y, d: () => { g.save(); drawTraveler(g, this.ghost, d.x, d.y, { dir: 'right', pose: d.walking && d.gear !== 'board' && d.gear !== 'raft' ? 'walk' : 'idle', f, scale: 2.1 }, d.gear === 'board' ? 'raft' : d.gear, f); g.restore(); } });
    }
    if (gear === 'board') drawCraft(g, this.cx * T, this.cy * T + 8, 'board', f, 1, this.moving);
    for (const [i, d] of this.devices.entries()) items.push({ y: d.y * T + T - (d.c === 'M' ? T : 0), d: () => this.drawDevice(g, d, i) });
    // 急流の上手の滝、つる草の崖、水門の水路と貯水槽
    const fallX = map[1].indexOf('W'), cliffX = a.barrier === 'V' ? map[1].indexOf('V') : -1;
    if (fallX >= 0) items.push({ y: T * 3 - 1, d: () => drawWaterfall(g, fallX * T, f, this.sparks, look === 'snow') });
    if (cliffX >= 0) items.push({ y: 39, d: () => drawCliff(g, (cliffX - 3) * T, 7 * T, f, th) });
    if (q?.key === 'charmfire') {
      const solved = !!this.hooks.state().gates?.charmfire, flow = solved ? (cut ? p : 1) : 0;
      drawChannels(g, this.devices, q, f, flow);
      items.push({ y: q.Y - 2, d: () => drawTank(g, q, f, flow, cut && solved ? p : 0) });
    }
    const nth = {};
    for (const [px, py, kind] of a.pieces || []) { const i = nth[kind] = (nth[kind] ?? -1) + 1; items.push({ y: py * T + T, d: () => drawPiece(g, kind, px * T + T / 2, py * T + T - 2, f, this.sparks, i) }); }
    for (const e of a.exits) if (e.stair) items.push({ y: e.y * T + (e.stair === 'up' ? T - 6 : 0), d: () => drawStairs(g, e.x * T + T / 2, e.y * T + T - 4, f, e.stair === 'up') });
    const spots = a.id === 's7m0' || look === 'skyway' || a.secret ? [] : landmarkSpots(map), hidden = (x, y) => spots.some(([lx, ly]) => abs(x - lx) <= 1 && y - ly >= -1 && y - ly <= 1);
    for (const [i, [lx, ly]] of spots.entries()) items.push({ y: ly * T + T + 2, d: () => drawLandmark(g, look, lx * T + T / 2, ly * T + T, f, i) });
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const c = map[y][x], X = x * T + T / 2, Y = y * T + T;
      if ((c === '~' || c === 'w') && hash(x, y) > 0.55) { const k = (f * 0.008 + hash(y, x)) % 1; g.beginPath(); g.ellipse(X + sin(f * 0.01 + x) * 5, Y - T / 2, 3 + k * 15, 1.5 + k * 5, 0, 0, TAU); line(g, a.theme === 'volcano' ? `rgba(255,230,120,${0.7 * (1 - k)})` : `rgba(255,255,255,${0.5 * (1 - k)})`, 1.6); }
      // 崖にまとめて描く岩は、1マスずつは描かない
      if (c === '#' && cliffX >= 0 && y <= 2 && abs(x - cliffX) <= 3) continue;
      if (c === 'X') items.push({ y: Y - T, d: () => this.drawChasm(g, x, y, X, Y) });
      if (isObstacle(c)) items.push({ y: c === 'R' ? Y : c === 'V' ? 40 : Y - T + 4, d: () => this.drawObstacle(g, c, x, y, X, Y, this.cleared(c, open)) });
      if (c === 'W') items.push({ y: Y - T + 2, d: () => this.drawRapids(g, x, y) });
      if (c === 'Q') items.push({ y: Y - 2, d: () => this.drawSign(g, X, Y) });
      // 関門のすぐ手前の木や岩は、扉を隠さないように低く描く
      if ((c === 'T' || c === '#') && q && x * T >= q.X - T && x * T <= q.X + q.W && y * T >= q.Y + q.H && y * T < q.Y + q.H + T * 2) {
        items.push({ y: Y, d: () => { g.save(); g.translate(X, Y); g.scale(0.46, 0.42); g.translate(-X, -Y); this.drawThing(g, c, x, y, X, Y, th, a); g.restore(); } });
        continue;
      }
      const prop = (c === 'T' || c === '#') && !hidden(x, y) ? propAt(map, x, y, look) : null;
      if (prop) items.push({ y: Y - 2, d: () => { oval(g, X, Y - 4, 22, 7); fill(g, 'rgba(10,6,30,0.25)'); prop(g, X, Y - 4, f); } });
      else if ('T#tbrwhHPCU'.includes(c) && !((c === 'T' || c === '#') && hidden(x, y))) items.push({ y: Y - (c === 'T' || c === '#' ? hash(x, y) * 8 : 0), d: () => this.drawThing(g, c, x, y, X, Y, th, a) });
    }
    for (const e of this.enemies) {
      const def = ENEMIES[e.ids[0]], X = e.x * T, Y = e.y * T + 16;
      items.push({ y: Y, d: () => {
        g.save(); g.translate(X, Y); g.rotate(e.lean * 0.07); g.scale(1.25, 1.25);
        drawEnemy(g, def, 0, 0, { f: f + e.seed, act: e.moving ? 'walk' : 'idle', scale: def.boss ? 2 : def.elite ? 1.7 : 0.95, key: 'field' + e.seed });
        g.restore();
        if (e.ids.length > 1) this.label(g, '×' + e.ids.length, X + 18, Y, 13);
        // 章の主は「再戦」、寄り道の主は「再戦○回目」と段階名を出す(勝つほど報酬も増える)
        if (e.guard != null) this.label(g, '風の番人', X, Y - 62, 13, '#ffe8b0');
        if (e.boss) this.label(g, def.name + (e.rematch ? (def.elite ? ` 再戦${e.rematch}回目${eliteTierOf(e.rematch) >= 2 ? '・' + eliteTierName(e.rematch) : ''}` : ' 再戦') : ''), X, Y - 100, 14, '#ffd0c0');
      } });
    }
    const HX = this.cx * T, HY = this.cy * T + 14;
    items.push({ y: HY, d: () => {
      const p = this.pose, pose = p ? p.name : this.moving ? 'walk' : 'idle';
      let dir = this.dir;
      if (p && p.name !== 'pick' && (dir === 'up' || dir === 'down')) dir = p.at[0] + 0.5 >= this.cx ? 'right' : 'left';
      drawTraveler(g, this.hero, HX, HY, { dir, pose: pose === 'walk' && (gear === 'board' || gear === 'raft') ? 'idle' : pose, k: p ? p.t / p.len : 0, f: p ? p.t + f : this.moving && this.run ? f * 1.6 : f, scale: 2.1 }, gear === 'board' ? 'raft' : gear, f);
    } });
    items.sort((p, q) => p.y - q.y).forEach(i => i.d());
    if (a.dark) this.drawDark(g, view, cw, ch);
    for (const p of this.fx) {
      if (p.t < 0) continue;
      if (p.ob) { this.drawOpening(g, p); continue; }
      if (p.dust) { oval(g, p.x * T + sin(p.x * 9) * 6, p.y * T + 8 - p.t * 0.3, 3 + p.t * 0.3, 2 + p.t * 0.18); fill(g, `rgba(255,250,235,${0.45 * (1 - p.t / p.life)})`); continue; }
      const X = p.x * T + sin(p.t * 0.1) * 6, Y = p.y * T - min(40, p.t * 1.6) - p.t * 0.25;
      g.globalAlpha = min(1, (p.life - p.t) / 20);
      this.label(g, `${p.item.name} 品質${p.item.q}`, X, Y, 15, '#fff6c8'); g.globalAlpha = 1;
    }
    // 沖から寄せる波
    if (look === 'wreck') for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      if (!'~LO'.includes(map[y][x])) continue;
      const k = (f * 0.006 + y * 0.27 + hash(x, y) * 0.2) % 1, X = x * T + T / 2, Y = y * T + k * T;
      g.beginPath(); g.moveTo(X - 17, Y + 3); g.quadraticCurveTo(X, Y - 5, X + 17, Y + 3); line(g, `rgba(255,255,255,${0.55 * sin(k * PI)})`, 2.6);
    }
    if (look === 'onsen' || look === 'cloud') for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      if (map[y][x] !== '~' || hash(x, y) < (look === 'cloud' ? 0.35 : 0.55)) continue;
      const k = (f * (look === 'cloud' ? 0.0015 : 0.004) + hash(y, x)) % 1, X = x * T + T / 2, Y = y * T + T / 2;
      if (look === 'onsen') glow(g, X + sin(f * 0.02 + x) * 8, Y - k * 46, 18 + k * 22, '#ffffff', 0.5 * sin(k * PI));
      else for (const [dx, dy, r] of [[0, 0, 17], [18, 4, 13], [-17, 5, 12]]) glow(g, X + dx + sin(k * TAU) * 22, Y + dy, r * 1.5, '#ffffff', 0.85);
    }
    if (q?.key === 'veil' && this.byItem(q)) this.drawStorm(g, q, f, mw, mh, view, cw, ch, [gear === 'canopy' && [HX, HY], d && [d.x, d.y]].filter(Boolean));
    else if (q) drawGateSky(g, q, p, f, mw, mh);
    drawParticles(g, this.sparks);
    drawAir(g, this.area, view[0], view[1], cw, ch, f);
    this.air(g, th.air, view[0], view[1], cw, ch, HX, HY);
    if (!a.dark) this.light(g, a.theme, view[0], view[1], cw, ch);
    if (cut) this.drawCutFront(g, view, cw, ch);
    else if (q && !open[q.key] && hypot(this.cx * T - q.X - T, this.cy * T - q.Y - T) < T * 6) this.drawNeed(g, q);
    g.restore();
    // 調べられるものの目印
    const n = !this.pose && !cut && this.near();
    if (n) { const X = (n.chief ? n.chief.x * T : n.x * T + T / 2) - view[0], Y = (n.chief ? n.chief.y * T - 120 : n.y * T - 26) - view[1] + sin(f * 0.1) * 3; this.prompt = [X, max(70, Y)]; } else this.prompt = null;
  }
  label(g, t, x, y, size, color = '#fff') { g.font = `800 ${size}px "BIZ UDPGothic","Meiryo",sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#2b1638'; g.strokeText(t, x, y); g.fillStyle = color; g.fillText(t, x, y); g.textAlign = 'left'; }

  /** 地方ごとの光と、画面のふちの落ち込み */
  light(g, theme, camX, camY, cw, ch) {
    const sun = { meadow: '#fff0b0', hill: '#ffe8a0', forest: '#b8f0d0', lake: '#d0f0ff', mine: '#c0a8ff', desert: '#ffd890', glass: '#d8f0ff', snow: '#e8f4ff', volcano: '#ff9050', tower: '#c8b0ff' }[theme] || '#fff0b0';
    g.save(); g.globalCompositeOperation = 'soft-light';
    glow(g, camX + cw * 0.18, camY - 60, cw * 0.8, sun, 0.55);
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 4; i++) { const x = camX + i * 270 - 60 + sin(this.f * 0.004 + i) * 30; g.beginPath(); g.moveTo(x, camY); g.lineTo(x + 70, camY); g.lineTo(x + 330, camY + ch); g.lineTo(x + 180, camY + ch); g.closePath(); g.globalAlpha = 0.03 + 0.018 * sin(this.f * 0.01 + i * 2); g.fillStyle = sun; g.fill(); }
    g.globalAlpha = 1;
    const v = g.createRadialGradient(camX + cw / 2, camY + ch / 2, ch * 0.45, camX + cw / 2, camY + ch / 2, cw * 0.68);
    v.addColorStop(0, 'rgba(24,12,56,0)'); v.addColorStop(1, 'rgba(24,12,56,0.42)'); g.fillStyle = v; g.fillRect(camX, camY, cw, ch);
    g.restore();
  }

  /** 空気: 地方ごとの舞うもの */
  air(g, kind, camX, camY, cw, ch, HX, HY) {
    const f = this.f;
    const wrap = (v, m) => ((v % m) + m) % m;
    if (kind === 'mist') for (let i = 0; i < 5; i++) glow(g, camX + wrap(i * 260 + f * 0.25, cw + 300) - 150, camY + 90 + i * 110, 170, '#ffffff', 0.08);
    const spec = { pollen: [16, '#fff6b0', 0.3, -0.15, 1.8], firefly: [22, '#d8ffb0', 0.12, -0.1, 2.2], mist: [10, '#ffffff', 0.3, 0.02, 1.6], dust: [18, '#ffe0c0', 0.06, 0.12, 1.3], sand: [40, '#fff0c0', 3.2, 0.25, 1.3], spark: [20, '#e8fcff', 0.05, -0.2, 2.2], snow: [60, '#ffffff', 0.4, 0.9, 2.2], ember: [28, '#ffb050', 0.25, -0.8, 2], star: [26, '#d8d0ff', 0.05, -0.12, 2] }[kind];
    const [n, col, vx, vy, r] = spec;
    for (let i = 0; i < n; i++) {
      const x = camX + wrap(i * 197 + f * vx * (1 + (i % 3) * 0.3) + sin(f * 0.02 + i) * 14 - camX * 0.3, cw), y = camY + wrap(i * 131 + f * vy * (1 + (i % 4) * 0.2) + sin(f * 0.015 + i * 2) * 12 - camY * 0.3, ch);
      const tw = 0.55 + sin(f * 0.07 + i * 1.3) * 0.35;
      if (kind === 'firefly' || kind === 'ember') { g.globalAlpha = tw; oval(g, x, y, r * 2.6); g.fillStyle = col + '55'; g.fill(); }
      g.globalAlpha = tw; if (kind === 'spark' || kind === 'star') star(g, x, y, r * 2, 0.3, 4); else oval(g, x, y, r, r * (kind === 'sand' ? 0.5 : 1)); fill(g, col); g.globalAlpha = 1;
    }
    if (kind === 'dust' || kind === 'star') { const rg = g.createRadialGradient(HX, HY - 30, 100, HX, HY - 30, 520); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, kind === 'dust' ? 'rgba(10,4,20,0.66)' : 'rgba(8,6,40,0.5)'); g.fillStyle = rg; g.fillRect(camX, camY, cw, ch); }
  }

  // ---------- 関門まわり ----------
  /** 天幕で渡るときは砂嵐は止まない。天幕のまわりだけ、風がよける */
  drawStorm(g, q, f, mw, mh, view, cw, ch, holes) {
    const cv = (this.skyCv ||= document.createElement('canvas'));
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    const s = cv.getContext('2d');
    s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, cw, ch); s.translate(-view[0], -view[1]);
    drawGateSky(s, q, 0, f, mw, mh);
    s.globalCompositeOperation = 'destination-out';
    for (const [x, y] of holes) { const r = s.createRadialGradient(x, y - 45, 40, x, y - 45, 190); r.addColorStop(0, 'rgba(0,0,0,0.96)'); r.addColorStop(1, 'rgba(0,0,0,0)'); s.fillStyle = r; s.fillRect(x - 190, y - 235, 380, 380); }
    s.globalCompositeOperation = 'source-over';
    g.drawImage(cv, view[0], view[1]);
    // 天幕に当たってそれる砂
    for (const [x, y] of holes) for (let i = 0; i < 5; i++) { const u = (f * 0.03 + i / 5) % 1, a = PI * (0.62 + u * 0.76); g.beginPath(); g.arc(x, y - 55, 74 + (i % 2) * 10, a - 0.28, a); line(g, `rgba(255,236,190,${sin(u * PI)})`, 2.4); }
  }
  drawLava(g, x, y) {
    const X = x * T, Y = y * T, f = this.f;
    const lava = tx => { const c = tileAt(this.area, tx, y); return c === 'Z' || (c === 'G' && gateOf(this.area) === 'boots'); };
    g.fillStyle = grad(g, X, 0, X + T, 0, 0, '#e8501a', 0.5, '#ff8a20', 1, '#d83c14'); g.fillRect(X, Y, T + 1, T + 1);
    for (let i = 0; i < 3; i++) { const k = (f * 0.007 + hash(x + i, y)) % 1; oval(g, X + 6 + hash(x, y + i) * (T - 12), Y + 6 + hash(x + i * 3, y) * (T - 12), 2 + k * 8, 1.4 + k * 5); fill(g, `rgba(255,230,120,${0.85 * (1 - k)})`); }
    oval(g, X + T / 2 + sin(f * 0.02 + y) * 9, Y + T / 2 + cos(f * 0.017 + x) * 9, 15, 8); fill(g, 'rgba(120,24,16,0.42)');
    if (!lava(x - 1)) { g.fillStyle = '#3a1c20'; g.fillRect(X, Y, 5, T); }
    if (!lava(x + 1)) { g.fillStyle = '#3a1c20'; g.fillRect(X + T - 5, Y, 5, T); }
    if (hash(x, y) > 0.6 && !((f + x * 31 + y * 17) % 40)) emit(this.sparks, 'ember', X + T / 2, Y + T / 2, 1, { w: 18, h: 18, speed: 0.6, lift: 1, color: '#ffc040', size: 3.6, life: 50 });
  }
  /** 灯籠・鳴り石・レバー・番人の風の碑 */
  drawDevice(g, d, i) {
    const s = this.hooks.state(), key = gateOf(this.area), f = this.f, X = d.x * T + T / 2, Y = d.y * T + T, done = !!s.gates?.[key], prog = s.gateProg?.[key] || [], hit = (this.flash[i] || 0) / 40;
    oval(g, X, Y - 4, 20, 6.5); fill(g, 'rgba(10,6,30,0.28)');
    if (key === 'lantern') {
      const lit = done || prog.includes(i);
      g.fillStyle = '#8a9a92'; g.beginPath(); g.roundRect(X - 14, Y - 12, 28, 10, 3); g.fill(); line(g, '#2a3a38', 2); g.fillRect(X - 6, Y - 34, 12, 24); g.strokeRect(X - 6, Y - 34, 12, 24);
      g.beginPath(); g.roundRect(X - 14, Y - 54, 28, 22, 4); fill(g, lit ? '#ffe9a0' : '#42504e'); line(g, '#2a3a38', 2.4);
      g.beginPath(); g.moveTo(X - 22, Y - 53); g.lineTo(X, Y - 70); g.lineTo(X + 22, Y - 53); g.closePath(); fill(g, '#6a8a78'); line(g, '#2a3a38', 2);
      if (lit) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, X, Y - 43, 56 + sin(f * 0.1 + i) * 5, '#ffc850', 0.75); g.restore(); }
      this.label(g, ['日', '星', '月'][i], X - 5 + 5, Y - 14, 13, lit ? '#fff2a0' : '#fff');
    } else if (key === 'bell') {
      const col = ['#ff8a9a', '#ffd35c', '#7ae0a0', '#8ac0ff'][i], up = hit * 8;
      g.beginPath(); g.roundRect(X - 16, Y - 14, 32, 12, 4); fill(g, '#8a90b0'); line(g, '#2a2a48', 2);
      g.beginPath(); g.moveTo(X - 11, Y - 14); g.lineTo(X - 14, Y - 44 - up); g.lineTo(X, Y - 60 - up); g.lineTo(X + 14, Y - 44 - up); g.lineTo(X + 11, Y - 14); g.closePath(); fill(g, grad(g, X - 14, Y - 60, X + 14, Y - 14, 0, '#ffffff', 0.4, col, 1, '#5a4a88')); line(g, '#2a2a48', 2.2);
      if (hit || done) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, X, Y - 38, 60, col, done ? 0.5 : hit); g.restore(); }
      if (hit) for (const r of [0, 0.35]) { const u = 1 - hit + r; if (u < 1) { g.beginPath(); g.ellipse(X, Y - 36, 14 + u * 60, 10 + u * 38, 0, 0, TAU); line(g, col, 3 * (1 - u)); } }
    } else if (key === 'charmfire') {
      const count = (this.pulls ||= {})[this.area + i] || 0, dir = count % 2 ? 1 : -1;
      g.beginPath(); g.roundRect(X - 17, Y - 18, 34, 16, 4); fill(g, '#6a4a50'); line(g, '#24141c', 2.2);
      g.beginPath(); g.moveTo(X, Y - 14); g.lineTo(X + dir * 17, Y - 44); line(g, '#24141c', 8); line(g, '#c8c0d0', 4.5);
      oval(g, X + dir * 17, Y - 45, 7); fill(g, '#e84a3a'); line(g, '#24141c', 2);
      // 水の管
      g.beginPath(); g.arc(X, Y - 10, 22, 0.15, PI - 0.15); line(g, '#4a7ab0', 5);
      this.label(g, '水門' + (i + 1), X, Y + 12, 11, '#c8e8ff');
    } else if (key === 'veil') {
      const calm = done || prog.includes(i);
      g.beginPath(); g.moveTo(X - 14, Y - 2); g.lineTo(X - 9, Y - 52); g.lineTo(X, Y - 62); g.lineTo(X + 9, Y - 52); g.lineTo(X + 14, Y - 2); g.closePath(); fill(g, grad(g, X - 14, 0, X + 14, 0, 0, '#e0b878', 1, '#8a6438')); line(g, '#3a2410', 2.2);
      g.save(); g.translate(X, Y - 40); g.rotate(calm ? 0 : f * 0.16); for (let k = 0; k < 3; k++) { g.rotate(TAU / 3); g.beginPath(); g.arc(0, -5, 6, PI * 0.4, PI * 1.6); line(g, calm ? '#7a5a30' : '#e8fff8', 2.6); } g.restore();
      if (!calm) for (let k = 0; k < 4; k++) { const a = f * 0.09 + k * TAU / 4; oval(g, X + cos(a) * 30, Y - 24 + sin(a) * 10, 9, 2.6, a + PI / 2); fill(g, 'rgba(240,210,150,0.8)'); }
    }
  }
  drawSign(g, X, Y) {
    oval(g, X, Y - 4, 22, 7); fill(g, 'rgba(10,6,30,0.28)');
    g.beginPath(); g.moveTo(X - 18, Y - 4); g.lineTo(X - 17, Y - 40); g.quadraticCurveTo(X, Y - 56, X + 17, Y - 40); g.lineTo(X + 18, Y - 4); g.closePath(); fill(g, grad(g, X - 18, 0, X + 18, 0, 0, '#c8c4d0', 1, '#7a748c')); line(g, '#2a2440', 2.4);
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(X - 10, Y - 36 + i * 9); g.lineTo(X + 10 - i * 3, Y - 36 + i * 9); line(g, 'rgba(40,30,60,0.6)', 2.4); }
    this.sparkle(g, X + 18, Y - 48);
  }
  /** 閉じた関門の上に、何が要るかを出す */
  drawNeed(g, q) {
    const kind = GATE_KIND[q.key], x = q.X + T, y = q.Y - (q.key === 'starkey' || q.key === 'bell' ? 190 : 110) + sin(this.f * 0.05) * 4;
    const text = kind === 'craft' ? `${RECIPES[q.key].name} 品質${RECIPES[q.key].need}` : GOAL_TEXT[q.key];
    const w = max(150, text.length * 14 + 76);
    g.beginPath(); g.roundRect(x - w / 2, y - 26, w, 52, 14); fill(g, 'rgba(30,18,56,0.9)'); line(g, '#ffd878', 2.4);
    g.beginPath(); g.moveTo(x - 10, y + 26); g.lineTo(x, y + 40); g.lineTo(x + 10, y + 26); fill(g, 'rgba(30,18,56,0.9)');
    glow(g, x - w / 2 + 30, y, 30, '#fff0b0', 0.5);
    const img = keyIcon(q.key);
    if (kind !== 'craft') this.label(g, '!', x - w / 2 + 30, y + 11, 32, '#ffd35c');
    else if (img.complete && img.naturalWidth) g.drawImage(img, x - w / 2 + 10, y - 20, 40, 40);
    this.label(g, text, x + 24, y + 5, 14, '#fff');
  }
  drawCutFront(g, view, cw, ch) {
    const t = this.cut.t, q = this.gate;
    const extra = this.worn(q) ? DEMO : 0, hold = CUT.hold + extra, end = CUT.end + extra;
    if (q.byItem && t > CUT.fly && t < CUT.burst) {
      const u = span(t, CUT.fly, CUT.burst), [x, y] = this.flyPos(u), img = keyIcon(q.key), sz = 44 + sin(u * PI) * 30;
      g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, 50 + u * 50, '#fff0a0', 0.8);
      g.translate(x, y); g.rotate(this.f * 0.05); for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); g.beginPath(); g.moveTo(-4, 0); g.lineTo(0, -40 - u * 50); g.lineTo(4, 0); fill(g, 'rgba(255,240,170,0.35)'); } g.restore();
      if (img.complete && img.naturalWidth) g.drawImage(img, x - sz / 2, y - sz / 2, sz, sz);
    }
    const flash = t >= CUT.burst ? max(0, 1 - (t - CUT.burst) / 24) : 0;
    if (flash) { g.fillStyle = `rgba(255,252,230,${flash * 0.9})`; g.fillRect(view[0] - 20, view[1] - 20, cw + 40, ch + 40); }
    // 上下の黒い帯
    const bar = 46 * smooth(span(t, 0, 24)) * (1 - smooth(span(t, hold, end)));
    g.fillStyle = '#0a0618'; g.fillRect(view[0] - 20, view[1] - 20, cw + 40, bar + 20); g.fillRect(view[0] - 20, view[1] + ch - bar, cw + 40, bar + 20);
  }

  // ---------- 障害物 ----------
  /** 開いた瞬間の動き: 岩は砕け、つるは伸び、水は凍り広がり、風は渦を巻く */
  opening(x, y, tile) {
    this.fx.push({ t: 0, life: 56, x: x + 0.5, y: y + 0.5, ob: tile });
    const X = (x + 0.5) * T, Y = (y + 0.4) * T, L = this.sparks;
    this.shake = tile === 'R' ? 14 : 6;
    emit(L, 'ring', X, Y, 2, { speed: 0, size: 10, color: '#fff6c0', life: 34, delay: 10 });
    if (tile === 'R') { emit(L, 'shard', X, Y - 20, 34, { speed: 7, lift: 3, color: ['#b8a090', '#8a7060', '#d8c4a8'], size: 8, life: 70 }); emit(L, 'smoke', X, Y - 10, 18, { w: 20, speed: 3, color: '#c8b8a8', size: 13, life: 80 }); emit(L, 'spark', X, Y - 20, 30, { speed: 8, color: ['#ffd060', '#ff8030'], size: 5, life: 40 }); }
    else if (tile === 'V') { emit(L, 'spark', X, Y, 26, { w: 16, h: 40, speed: 4, color: ['#fff2c0', '#ffb060'], size: 4, life: 34 }); emit(L, 'twinkle', X, Y - 20, 20, { h: 40, speed: 2, color: '#e8ffc0', size: 7, delay: 30 }); }
    else if (tile === 'I') { emit(L, 'shard', X, Y, 22, { speed: 5, lift: 2, color: ['#e8fbff', '#a8dcf8'], size: 6, life: 60 }); emit(L, 'twinkle', X, Y, 30, { w: 30, h: 30, speed: 3, color: ['#ffffff', '#bfe8ff'], size: 8, life: 60, delay: 20 }); emit(L, 'steam', X, Y, 12, { w: 26, speed: 1.4, color: '#e8f8ff', size: 11, life: 70 }); }
    else { emit(L, 'mote', X, Y + 20, 34, { w: 18, speed: 1.4, lift: 3, color: ['#d0fff0', '#a0e8ff'], size: 4, life: 70, delay: 30 }); emit(L, 'petal', X, Y + 20, 16, { speed: 2, lift: 3.4, color: '#d8f8e0', size: 5, life: 70, delay: 20 }); }
  }
  drawOpening(g, p) {
    const u = p.t / p.life, X = p.x * T, Y = p.y * T;
    g.globalAlpha = 1 - u * u;
    if (p.ob === 'R') {
      if (u < 0.3) glow(g, X, Y, 40 + u * 220, '#ffd080', 1 - u / 0.3);
      for (let i = 0; i < 14; i++) { const an = i * 2.4, d = u * (50 + (i % 4) * 22); g.save(); g.translate(X + cos(an) * d, Y + sin(an) * d * 0.6 - sin(u * PI) * (26 + i % 5 * 8)); g.rotate(u * 9 + i); g.beginPath(); g.moveTo(-7, 4); g.lineTo(0, -7); g.lineTo(8, 3); g.closePath(); fill(g, '#9a8070'); line(g, '#33241e', 1.4); g.restore(); }
    } else if (p.ob === 'V') {
      for (let i = 0; i < 4; i++) { const k = min(1, max(0, u * 2.4 - i * 0.3)); if (k) for (let n = 0; n < 3; n++) { const dx = (i % 2 ? 6 : -12) + n * 5; g.beginPath(); g.moveTo(X + dx, Y + 22 - i * 16); g.lineTo(X + dx - 3, Y + 22 - i * 16 + 13 * k); line(g, '#fff6d0', 2.6); } }
    } else if (p.ob === 'I') {
      for (let i = 0; i < 3; i++) { const k = max(0, u * 1.6 - i * 0.2); g.beginPath(); g.ellipse(X, Y, k * 70, k * 32, 0, 0, TAU); line(g, '#eaffff', 4 * (1 - u) + 1); }
      for (let i = 0; i < 8; i++) { const an = i / 8 * TAU; star(g, X + cos(an) * u * 62, Y + sin(an) * u * 34, 9 * (1 - u) + 2, 0.25, 6, an); fill(g, '#ffffff'); }
    } else {
      for (let i = 0; i < 20; i++) { const an = i * 0.9 + u * 14, d = 12 + (i % 5) * 9; oval(g, X + cos(an) * d, Y + 30 - ((u * 120 + i * 7) % 90) + sin(an) * 6, 6, 2.6, an); fill(g, '#d0fff0'); }
    }
    g.globalAlpha = 1;
  }
  drawChasm(g, x, y, X, Y) {
    const X0 = x * T, Y0 = y * T, f = this.f;
    g.fillStyle = grad(g, 0, Y0, 0, Y0 + T, 0, '#241838', 1, '#0c0818'); g.fillRect(X0, Y0, T + 1, T + 1);
    if (tileAt(this.area, x, y - 1) !== 'X' && tileAt(this.area, x, y - 1) !== 'F') { g.fillStyle = '#8a7a68'; g.fillRect(X0, Y0, T + 1, 7); g.fillStyle = '#5a4a40'; for (let i = 0; i < 3; i++) g.fillRect(X0 + i * 16 + 2, Y0 + 7, 10, 4 + hash(x + i, y) * 8); }
    // 裂け目のふち: 左右と下に、欠けた岩を並べる
    const gap = (dx, dy) => !'XF'.includes(tileAt(this.area, x + dx, y + dy));
    const rock = (rx, ry, r) => { g.beginPath(); g.moveTo(rx - r, ry + r * 0.4); g.lineTo(rx - r * 0.5, ry - r * 0.7); g.lineTo(rx + r * 0.6, ry - r * 0.6); g.lineTo(rx + r, ry + r * 0.5); g.closePath(); fill(g, '#8a7a72'); line(g, '#3a2c30', 1.4); };
    for (const [dx, ex] of [[-1, X0], [1, X0 + T]]) if (gap(dx, 0)) for (let i = 0; i < 3; i++) rock(ex + dx * -3, Y0 + 9 + i * 16, 6 + hash(x + i, y + dx + 2) * 5);
    if (gap(0, 1)) for (let i = 0; i < 3; i++) rock(X0 + 8 + i * 16, Y0 + T - 2, 8 + hash(x + i * 3, y) * 4);
    const k = (f * 0.006 + hash(x, y)) % 1;
    g.globalAlpha = sin(k * PI) * 0.45; g.beginPath(); g.moveTo(X - 6 + sin(f * 0.03 + x) * 8, Y - k * T); g.lineTo(X - 6 + sin(f * 0.03 + x) * 8, Y - k * T - 14); line(g, '#cfe8ff', 2); g.globalAlpha = 1;
  }

  /** 急流: 白い筋が勢いよく流れ、岩に当たってしぶきを上げる */
  drawRapids(g, x, y) {
    const X0 = x * T, Y0 = y * T, f = this.f;
    g.save(); g.beginPath(); g.rect(X0, Y0, T, T); g.clip();
    for (let i = 0; i < 4; i++) {
      const ly = Y0 + 6 + i * 12, start = (f * (5 + i % 2 * 2) + i * 29 + y * 37) % 72;
      for (let sx = Math.floor(X0 / 72 - 1) * 72 + start; sx < X0 + T; sx += 72) { g.beginPath(); g.moveTo(sx, ly); g.quadraticCurveTo(sx + 18, ly - 5, sx + 40, ly + 1); line(g, i % 2 ? 'rgba(255,255,255,0.9)' : 'rgba(200,240,255,0.7)', 3); }
    }
    g.restore();
    if (hash(x, y * 3) > 0.62) {
      const rx = X0 + 14 + hash(x, y) * 20, ry = Y0 + 20 + hash(y, x) * 14;
      g.beginPath(); g.moveTo(rx - 9, ry + 5); g.lineTo(rx - 4, ry - 7); g.lineTo(rx + 6, ry - 5); g.lineTo(rx + 10, ry + 5); g.closePath(); fill(g, '#6a7488'); line(g, '#222a3c', 1.8);
      for (let i = 0; i < 3; i++) { const k = (f * 0.06 + i / 3) % 1; oval(g, rx - 10 - k * 12, ry + 2 - sin(k * PI) * 9 + i * 2, 3.4 * (1 - k) + 1); fill(g, `rgba(255,255,255,${1 - k})`); }
    }
  }

  drawObstacle(g, c, x, y, X, Y, open) {
    const f = this.f, X0 = x * T, Y0 = y * T, under = tileAt(this.area, x, y + 1) !== c;
    const hint = () => { if (!open && under) this.sparkle(g, X + 17, Y - 40); };
    if (c === 'R') {
      if (open) { for (const [dx, dy, r] of [[-19, -8, 6], [18, -12, 7], [-13, -34, 4], [16, -36, 4]]) { oval(g, X + dx, Y + dy, r, r * 0.7); fill(g, '#9a8c80'); line(g, '#3a2e2a', 1.4); } return; }
      g.beginPath(); g.moveTo(X - 24, Y - 2); g.lineTo(X - 23, Y - 30); g.lineTo(X - 10, Y - 47); g.lineTo(X + 11, Y - 45); g.lineTo(X + 23, Y - 28); g.lineTo(X + 24, Y - 2); g.closePath();
      fill(g, grad(g, X - 24, Y - 47, X + 20, Y, 0, '#d8c4a8', 1, '#6a5448')); line(g, '#33241e', 2.6);
      g.beginPath(); g.moveTo(X - 3, Y - 44); g.lineTo(X + 4, Y - 31); g.lineTo(X - 5, Y - 21); g.lineTo(X + 3, Y - 9); g.lineTo(X, Y - 3); g.moveTo(X + 4, Y - 31); g.lineTo(X + 14, Y - 24); g.moveTo(X - 5, Y - 21); g.lineTo(X - 15, Y - 17); line(g, '#2a1a14', 2.6);
      glow(g, X, Y - 24, 16, '#ff9a50', 0.25 + sin(f * 0.06) * 0.12); hint();
    } else if (c === 'V') {
      g.fillStyle = grad(g, 0, Y0, 0, Y0 + T, 0, '#a08a78', 1, '#6a5854'); g.fillRect(X0, Y0, T, T);
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(X0 + 2, Y0 + 9 + i * 15); g.lineTo(X0 + T * 0.45, Y0 + 13 + i * 15); g.lineTo(X0 + T - 2, Y0 + 8 + i * 15); line(g, 'rgba(50,32,32,0.55)', 2); }
      for (const [dx, ph] of [[-11, 0], [9, 2]]) {
        const sw = open ? 0 : sin(f * 0.03 + ph + y) * 2.4;
        g.beginPath(); g.moveTo(X + dx, Y0); g.quadraticCurveTo(X + dx + sw * 2, Y0 + T / 2, X + dx + sw, Y0 + T); line(g, '#3f7a3a', 4);
        for (let k = 0; k < 3; k++) { oval(g, X + dx + sw + (k % 2 ? 6 : -6), Y0 + 8 + k * 15, 6, 3.4, k % 2 ? 0.6 : -0.6); fill(g, '#6ab45a'); line(g, '#2a5428', 1); }
      }
      // 崖はそのまま。開いたあとは、靴の爪の跡が残る
      if (open) for (let i = 0; i < 4; i++) { const dx = i % 2 ? 8 : -10, dy = 8 + i * 12; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(X + dx + k * 4, Y0 + dy); g.lineTo(X + dx + k * 4 - 2, Y0 + dy + 8); line(g, 'rgba(255,240,215,0.75)', 1.6); } }
      hint();
    } else if (c === 'I') {
      if (open) {
        g.beginPath(); g.roundRect(X0 + 1, Y0 - 1, T - 2, T + 2, 6); fill(g, grad(g, X0, Y0, X0 + T, Y0 + T, 0, '#f4ffff', 0.6, '#b0e4f4', 1, '#80c0e0')); line(g, '#5a9ac8', 2);
        g.beginPath(); g.moveTo(X0 + 8, Y0 + 30); g.lineTo(X0 + 22, Y0 + 12); g.moveTo(X0 + 28, Y0 + 38); g.lineTo(X0 + 40, Y0 + 22); line(g, 'rgba(255,255,255,0.9)', 2.4);
        const k = (f * 0.01 + hash(x, y)) % 1; if (k < 0.2) { star(g, X + 10, Y - T + 14, sin(k * 5 * PI) * 7, 0.2, 4); fill(g, '#fff'); }
      } else {
        this.drawRapids(g, x, y);
        hint();
      }
    } else if (c === 'F') {
      this.drawChasm(g, x, y, X, Y);
      // 吹き上げる風は、開く前も後も同じ。羽を持ったユノが、この風に乗る
      for (let i = 0; i < 4; i++) { const k = (f * 0.025 + i / 4) % 1; oval(g, X + sin(k * 9 + i) * 14, Y0 + T - k * T, 5 * (1 - k) + 1.5, 2.4, k * 4); fill(g, `rgba(190,240,220,${sin(k * PI)})`); }
      hint();
    }
  }

  // ---------- 立っているもの ----------
  drawThing(g, c, x, y, X, Y, th, a) {
    const f = this.f, h = hash(x, y), sway = sin(f * 0.025 + x * 1.3 + y) * 1.4, used = this.used[x + ',' + y];
    const ball = (bx, by, r, col) => { const s = r * 2.8; g.drawImage(clump(col, (x + y + floor(r)) % 3), bx - s / 2, by - s / 2, s, s); };
    const foliage = { snow: ['#7fa8a0', '#97bcb4'], mine: ['#4f6a68', '#62807a'], volcano: ['#7a5a3c', '#94704a'], tower: ['#4a5a8a', '#5f709f'], desert: ['#86a256', '#9cb866'], glass: ['#6fbcae', '#86cfc0'] }[a.theme];
    const bush = foliage ? foliage[0] : '#62a84e', crown = foliage || ['#79b85a', '#94d06c'];
    const cap = (cx, cy, r) => { if (a.theme === 'snow') { g.beginPath(); g.ellipse(cx, cy - r * 0.55, r * 0.75, r * 0.4, 0, 0, TAU); fill(g, '#f8fcff'); } };
    const shadow = (w = 18, x_ = X) => { oval(g, x_, Y - 5, w, 6); fill(g, 'rgba(10,6,30,0.25)'); };
    if (c === 'T') { const edge = y === 0, hh = hash(y, x); if (edge) this.drawTree(g, x, y, X + T * 0.5, Y - 30 - h * 14, th, 0.7 + h * 0.3, sway, ball, () => {}); this.drawTree(g, x, y, X + (h - 0.5) * (edge ? 22 : 12), Y - hh * (edge ? 22 : 6) + (edge ? 8 : 0), th, (edge ? 0.7 + hash(x + 5, y) * 0.75 : 0.85 + hash(x + 5, y) * 0.35), sway, ball, edge ? () => {} : shadow); }
    else if (c === '#') {
      // 岩の固まり: 大小二つの角ばった岩。上の面は明るく、足もとは暗い
      const col = th.wall || '#8a8a90';
      const boulder = (bx, by, w, hh, k) => {
        const p = [[-w, 0], [-w * 0.92, -hh * (0.45 + k * 0.2)], [-w * 0.45, -hh * (0.9 + k * 0.1)], [w * 0.2, -hh], [w * 0.85, -hh * (0.62 + k * 0.2)], [w, -hh * 0.2], [w * 0.7, 2]];
        const path = list => { g.beginPath(); list.forEach(([px, py], n) => (n ? g.lineTo(bx + px, by + py) : g.moveTo(bx + px, by + py))); g.closePath(); };
        path(p); fill(g, grad(g, bx - w, by - hh, bx + w * 0.6, by, 0, tone(col, 0.06), 1, tone(col, -0.66))); line(g, tone(col, -0.75), 2);
        path([p[1], p[2], p[3], p[4], [w * 0.15, -hh * 0.66], [-w * 0.4, -hh * 0.56]]); fill(g, tone(col, 0.2));
        g.beginPath(); g.moveTo(bx - w * 0.4, by - hh * 0.56); g.lineTo(bx - w * 0.15, by - hh * 0.3); g.lineTo(bx - w * 0.3, by - 3); g.moveTo(bx + w * 0.15, by - hh * 0.66); g.lineTo(bx + w * 0.45, by - hh * 0.24); line(g, tone(col, -0.55), 1.4);
      };
      shadow(26);
      boulder(X - 5 + h * 8, Y - 8 - hash(y, x) * 6, 22 + h * 4, 40 + h * 16, hash(x, y + 2));
      boulder(X + (hash(x + 1, y) - 0.5) * 30, Y, 13 + hash(y + 3, x) * 6, 18 + hash(x, y + 7) * 14, h);
      if (h > 0.84) { glow(g, X - 4, Y - 24, 20, a.theme === 'mine' ? '#7fe0ff' : a.theme === 'volcano' ? '#ff8a40' : '#c9b8ff', 0.8); for (const [dx, dy, r] of [[-6, -22, 7], [3, -28, 5], [1, -16, 4]]) { star(g, X + dx, Y + dy, r, 0.4, 4); fill(g, '#f4fdff'); } }
    } else if (c === 't') {
      shadow(); g.beginPath(); g.moveTo(X - 7, Y - 4); g.lineTo(X - 5, Y - 30); g.lineTo(X + 5, Y - 30); g.lineTo(X + 7, Y - 4); g.closePath(); fill(g, th.trunk); line(g, '#3a2410', 1.4);
      if (used) { oval(g, X, Y - 30, 6, 3); fill(g, '#eecb94'); return; }
      ball(X - 10 + sway, Y - 36, 13, crown[0]); ball(X + 10 + sway, Y - 36, 13, crown[0]); ball(X + sway, Y - 48, 16, crown[1]); cap(X + sway, Y - 48, 16);
      for (const [dx, dy] of [[-10, -36], [8, -43], [2, -30]]) { oval(g, X + dx + sway, Y + dy, 3.6); fill(g, '#ffb13b'); line(g, '#a05a10', 1); }
      this.sparkle(g, X + 15, Y - 56);
    } else if (c === 'b') {
      shadow(); for (const [dx, dy, r] of [[-11, -13, 11], [11, -13, 11], [0, -20, 14]]) ball(X + dx + sway * 0.5, Y + dy, used ? r * 0.55 : r, used ? '#8a9a5a' : bush); cap(X + sway * 0.5, Y - 20, 14);
      if (!used) { for (const [dx, dy] of [[-10, -17], [4, -26], [11, -11]]) { oval(g, X + dx, Y + dy, 3.4); fill(g, '#ff8aa8'); line(g, '#a03a5a', 1); } this.sparkle(g, X + 16, Y - 33); }
    } else if (c === 'r') {
      shadow(); g.beginPath(); g.moveTo(X - 19, Y - 5); g.lineTo(X - 14, Y - 25); g.lineTo(X - 1, Y - (used ? 18 : 35)); g.lineTo(X + 14, Y - 23); g.lineTo(X + 19, Y - 5); g.closePath(); fill(g, grad(g, X - 16, Y - 35, X + 16, Y, 0, '#d4cfc6', 1, '#6a6478')); line(g, '#3a3248', 2);
      if (!used && a.nodes.rock.axe.includes('emberstone')) { glow(g, X, Y - 18, 24, '#ff5a20', 0.55 + sin(f * 0.05 + x) * 0.15); g.beginPath(); g.moveTo(X - 12, Y - 10); g.lineTo(X - 5, Y - 22); g.lineTo(X + 6, Y - 18); g.lineTo(X + 10, Y - 8); g.lineTo(X - 1, Y - 5); g.closePath(); fill(g, '#ff6a30'); line(g, '#701808', 2); }
      if (!used) { for (const [dx, dy] of [[-6, -17], [5, -25], [8, -11]]) { star(g, X + dx, Y + dy, 5, 0.45, 4); fill(g, a.theme === 'mine' || a.theme === 'volcano' ? '#ff9a5a' : '#bfe8ff'); } this.sparkle(g, X + 16, Y - 38); }
    } else if (c === 'w') {
      if (used) return;
      // 透き魚のいる深み: 氷の縁に囲まれた暗い淵
      if (a.nodes.water.net.includes('icefish')) { oval(g, X, Y - T / 2, 25, 16); fill(g, '#e4f2fc'); line(g, '#7c9cb4', 2); oval(g, X, Y - T / 2, 19, 11); fill(g, '#163450'); }
      for (let i = 0; i < 2; i++) { const k = (f * 0.015 + i * 0.5) % 1; g.beginPath(); g.ellipse(X, Y - T / 2, 6 + k * 16, 3 + k * 8, 0, 0, TAU); line(g, `rgba(255,255,255,${0.85 * (1 - k)})`, 2); }
      const fx = X + sin(f * 0.04) * 10, fy = Y - T / 2 + cos(f * 0.04) * 5, ang = -f * 0.04;
      g.save(); g.translate(fx, fy); g.rotate(Math.atan2(-sin(f * 0.04) * 5, cos(f * 0.04) * 10)); oval(g, 0, 0, 8, 3.6); fill(g, 'rgba(20,50,80,0.6)'); g.beginPath(); g.moveTo(-7, 0); g.lineTo(-13, -4 + sin(f * 0.3 + ang) * 2); g.lineTo(-13, 4 + sin(f * 0.3) * 2); g.closePath(); g.fill(); g.restore();
      this.sparkle(g, X + 15, Y - 36);
    } else if (c === 'P') this.drawPillar(g, X, Y, shadow);
    else if (c === 'U') this.drawDupPot(g, X, Y, shadow);
    else if (c === 'C') this.drawChest(g, X, Y, this.hooks.state().chests[this.area + ':' + x + ',' + y], shadow);
    else if (c === 'h' || c === 'H') {
      if (c === 'h' || tileAt(this.area, x - 1, y) === 'H' || tileAt(this.area, x, y - 1) === 'H') return;
      this.drawAtelier(g, x * T, y * T);
    }
  }

  drawTree(g, x, y, X, Y, th, s, sway, ball, shadow) {
    const f = this.f, col = th.leaf[floor(hash(x * 3, y) * 3)], kind = th.tree;
    const trunk = (w, h, lean = 0) => { g.beginPath(); g.moveTo(X - w, Y - 4); g.quadraticCurveTo(X - w * 0.4 + lean, Y - h * 0.5, X - w * 0.5 + lean, Y - h); g.lineTo(X + w * 0.5 + lean, Y - h); g.quadraticCurveTo(X + w * 0.6 + lean, Y - h * 0.5, X + w, Y - 4); g.closePath(); fill(g, th.trunk); line(g, 'rgba(0,0,0,0.35)', 1.4); };
    shadow(21 * s, X);
    if (kind === 'round') { trunk(6, 30 * s); ball(X - 12 * s + sway, Y - 34 * s, 15 * s, col); ball(X + 12 * s + sway, Y - 34 * s, 15 * s, col); ball(X + sway * 1.4, Y - 52 * s, 19 * s, col); if (hash(y, x) > 0.8) for (const [dx, dy] of [[-8, -40], [9, -52], [2, -30]]) { oval(g, X + dx * s + sway, Y + dy * s, 2.6); fill(g, '#ffb0c0'); } }
    else if (kind === 'tall') { trunk(7, 46 * s); for (const [dx, dy, r] of [[-11, -40, 13], [11, -46, 14], [0, -60, 16], [-3, -76, 11]]) ball(X + dx * s + sway, Y + dy * s, r * s, col); }
    else if (kind === 'pine' || kind === 'spire') {
      if (kind === 'pine') trunk(5, 18);
      for (let i = 0; i < 3; i++) { const by = Y - (kind === 'pine' ? 14 : 4) - i * 17 * s, w = (21 - i * 5) * s, k = kind === 'pine' ? sway * i * 0.5 : 0; g.beginPath(); g.moveTo(X - w, by); g.lineTo(X + k - (kind === 'spire' ? 2 : 0), by - 30 * s); g.lineTo(X + w, by); g.quadraticCurveTo(X, by + 6, X - w, by); fill(g, col); line(g, 'rgba(0,0,0,0.35)', 1.4); if (kind === 'pine') { g.beginPath(); g.moveTo(X - w * 0.45 + k, by - 17 * s); g.lineTo(X + k, by - 30 * s); g.lineTo(X + w * 0.45 + k, by - 17 * s); g.quadraticCurveTo(X + k, by - 12 * s, X - w * 0.45 + k, by - 17 * s); fill(g, '#f4fbff'); } }
    }
    else if (kind === 'willow') { trunk(6, 40 * s, 3); ball(X + 3 + sway, Y - 52 * s, 18 * s, col); for (let i = -3; i <= 3; i++) { const sx = X + 3 + i * 7 * s, sw = sin(f * 0.03 + i + x) * 3; g.beginPath(); g.moveTo(sx, Y - 54 * s); g.quadraticCurveTo(sx + i * 2, Y - 36 * s, sx + i * 3 + sw, Y - (20 + abs(i) * 2) * s); line(g, col, 3.4); } }
    else if (kind === 'palm') {
      if (hash(y, x * 3) > 0.55) { g.beginPath(); g.roundRect(X - 8, Y - 46 * s, 16, 42 * s, 8); fill(g, col); line(g, '#2a4a20', 1.6); for (const q of [-1, 1]) { g.beginPath(); g.moveTo(X + q * 7, Y - 20 * s); g.lineTo(X + q * 16, Y - 22 * s); g.lineTo(X + q * 16, Y - 34 * s); line(g, col, 7); } return; }
      trunk(5, 48 * s, 7); for (let i = 0; i < 6; i++) { const q = i - 2.5, ex = X + 7 + q * 11 * s + sway * 2, ey = Y - 48 * s + abs(q) * 7 - 6; g.beginPath(); g.moveTo(X + 7, Y - 48 * s); g.quadraticCurveTo(X + 7 + q * 6 * s, Y - 66 * s + abs(q) * 4, ex, ey); g.quadraticCurveTo(X + 7 + q * 6 * s, Y - 55 * s + abs(q) * 4, X + 7, Y - 48 * s); fill(g, col); line(g, '#3a5a26', 1); }
    } else if (kind === 'bamboo') {
      for (const [dx, hh, w] of [[-13, 62, 6], [2, 84, 7], [15, 52, 5]]) {
        const bx = X + dx * s, top = Y - hh * s, lean = sway * (hh / 40) + (hash(x + dx, y) - 0.5) * 8;
        g.beginPath(); g.moveTo(bx, Y - 4); g.quadraticCurveTo(bx, Y - hh * s * 0.5, bx + lean, top); line(g, '#24482c', w * s + 2.4); line(g, col, w * s); line(g, 'rgba(255,255,220,0.25)', w * s * 0.3);
        for (let k = 1; k < 4; k++) { const ky = Y - 4 - (hh * s - 4) * k / 4; g.beginPath(); g.moveTo(bx - w * s * 0.6 + lean * k * k / 16, ky); g.lineTo(bx + w * s * 0.6 + lean * k * k / 16, ky); line(g, '#24482c', 1.6); }
        for (let k = 0; k < 5; k++) { const a = -2.6 + k * 1.3 + hash(k, x) * 0.4; oval(g, bx + lean + cos(a) * 12 * s, top + 4 + sin(a) * 7 * s, 11 * s, 2.8 * s, a * 0.6); fill(g, k % 2 ? '#6ab45a' : '#3f8a48'); }
      }
    } else if (kind === 'crystal') {
      for (const [dx, h_, w] of [[-10, 34, 8], [10, 28, 7], [0, 58, 10]]) { const bx = X + dx * s, t = Y - 5 - h_ * s; g.beginPath(); g.moveTo(bx - w * s, Y - 5); g.lineTo(bx - w * s, t + 10); g.lineTo(bx, t); g.lineTo(bx + w * s, t + 10); g.lineTo(bx + w * s, Y - 5); g.closePath(); fill(g, grad(g, bx - w, t, bx + w, Y, 0, '#f4ffff', 0.45, col, 1, '#5a70a8')); line(g, '#4a5a90', 1.4); }
      const k = (f * 0.01 + hash(x, y)) % 1; if (k < 0.15) { star(g, X - 2, Y - 45 * s, sin(k / 0.15 * PI) * 9, 0.2, 4); fill(g, '#ffffff'); }
    } else if (kind === 'dead') {
      trunk(7, 40 * s); g.beginPath(); g.moveTo(X, Y - 36 * s); g.lineTo(X - 16 * s, Y - 54 * s); g.lineTo(X - 18 * s, Y - 66 * s); g.moveTo(X - 16 * s, Y - 54 * s); g.lineTo(X - 25 * s, Y - 56 * s); g.moveTo(X, Y - 38 * s); g.lineTo(X + 13 * s, Y - 60 * s); g.lineTo(X + 23 * s, Y - 63 * s); g.moveTo(X + 2, Y - 36 * s); g.lineTo(X + 4, Y - 70 * s); line(g, th.trunk, 4.4);
      if (hash(y, x) > 0.6) glow(g, X, Y - 10, 16, '#ff6a20', 0.45 + sin(f * 0.05 + x) * 0.2);
    } else if (kind === 'lamp') {
      g.beginPath(); g.roundRect(X - 13, Y - 56 * s, 26, 52 * s, 4); fill(g, grad(g, X - 13, 0, X + 13, 0, 0, '#5a58a0', 1, col)); line(g, '#9a96d0', 1.6);
      g.fillStyle = '#8a86c0'; g.fillRect(X - 16, Y - 58 * s, 32, 5); g.fillRect(X - 16, Y - 9, 32, 5);
      glow(g, X, Y - 34 * s, 15, '#ffe58a', 0.5 + sin(f * 0.04 + x + y) * 0.2); star(g, X, Y - 34 * s, 7, 0.45); fill(g, '#ffe58a');
    }
  }

  drawChest(g, X, Y, opened, shadow) {
    shadow(22);
    const body = () => { g.beginPath(); g.roundRect(X - 20, Y - 26, 40, 22, 5); fill(g, grad(g, X - 20, Y - 26, X + 20, Y - 4, 0, '#c8823c', 1, '#8a4a22')); line(g, '#3a1c10', 2.4); };
    if (opened) { g.beginPath(); g.roundRect(X - 20, Y - 44, 40, 16, 6); fill(g, '#9a5a2a'); line(g, '#3a1c10', 2.4); body(); g.beginPath(); g.ellipse(X, Y - 25, 16, 5, 0, 0, TAU); fill(g, '#2a1408'); return; }
    glow(g, X, Y - 22, 34, '#ffe58a', 0.35 + sin(this.f * 0.05) * 0.12);
    body();
    g.beginPath(); g.moveTo(X - 20, Y - 24); g.quadraticCurveTo(X - 20, Y - 40, X, Y - 40); g.quadraticCurveTo(X + 20, Y - 40, X + 20, Y - 24); g.closePath(); fill(g, grad(g, X, Y - 40, X, Y - 24, 0, '#e8a455', 1, '#b86c30')); line(g, '#3a1c10', 2.4);
    for (const dx of [-12, 12]) { g.beginPath(); g.moveTo(X + dx, Y - 37); g.lineTo(X + dx, Y - 5); line(g, '#ffd35c', 3); }
    g.beginPath(); g.roundRect(X - 5, Y - 27, 10, 11, 2); fill(g, '#ffe58a'); line(g, '#7a5010', 1.6);
    this.sparkle(g, X + 18, Y - 40);
  }

  drawDupPot(g, X, Y, shadow) {
    const f = this.f, found = this.hooks.state().dupPot;
    shadow(22);
    for (const q of [-1, 1]) { g.beginPath(); g.moveTo(X + q * 13, Y - 10); g.lineTo(X + q * 17, Y - 2); line(g, '#4a3418', 4); }
    g.beginPath(); g.moveTo(X - 18, Y - 32); g.quadraticCurveTo(X - 27, Y - 6, X, Y - 6); g.quadraticCurveTo(X + 27, Y - 6, X + 18, Y - 32); g.closePath(); fill(g, grad(g, X - 20, Y - 32, X + 18, Y - 6, 0, '#f0d080', 1, '#8a5a20')); line(g, '#3a2410', 2.4);
    oval(g, X, Y - 32, 19, 6); fill(g, '#c89a48'); line(g, '#3a2410', 2.4); oval(g, X, Y - 32, 14, 3.6); fill(g, found ? '#3a2a20' : '#c890ff');
    for (const q of [-1, 1]) { star(g, X + q * 8, Y - 18, 4.5, 0.45); fill(g, '#fff6d0'); }
    if (!found) { glow(g, X, Y - 36, 30, '#d8a0ff', 0.55 + sin(f * 0.05) * 0.15); for (let i = 0; i < 3; i++) { const k = (f * 0.01 + i / 3) % 1; oval(g, X + sin(i * 2 + f * 0.04) * 8, Y - 36 - k * 30, 3 * (1 - k) + 0.6); fill(g, `rgba(230,200,255,${1 - k})`); } this.sparkle(g, X + 20, Y - 46); }
  }

  drawPillar(g, X, Y, shadow) {
    const f = this.f, bob = sin(f * 0.05) * 3;
    shadow(20); g.beginPath(); g.moveTo(X - 16, Y - 4); g.lineTo(X - 10, Y - 14); g.lineTo(X + 10, Y - 14); g.lineTo(X + 16, Y - 4); g.closePath(); fill(g, '#b8b4c8'); line(g, '#4a4460', 1.6);
    g.beginPath(); g.rect(X - 7, Y - 46, 14, 33); fill(g, grad(g, X - 7, 0, X + 7, 0, 0, '#e8e4f4', 1, '#8a86a8')); line(g, '#4a4460', 1.6);
    for (const q of [-1, 1]) { g.beginPath(); g.moveTo(X + q * 7, Y - 44); g.quadraticCurveTo(X + q * 17, Y - 52, X + q * 9, Y - 62); line(g, '#c8a860', 3); }
    glow(g, X, Y - 62 + bob, 30, '#8ff0ff', 0.8); star(g, X, Y - 62 + bob, 11, 0.5, 4, f * 0.02); fill(g, '#f4ffff'); line(g, '#2a90a8', 1.6);
    for (let i = 0; i < 3; i++) { const k = (f * 0.008 + i / 3) % 1; oval(g, X + sin(i * 2 + f * 0.03) * 12, Y - 20 - k * 56, 1.8 * (1 - k) + 0.6); fill(g, `rgba(200,250,255,${1 - k})`); }
  }

  sparkle(g, x, y) { const k = (sin(this.f * 0.08 + x) + 1) / 2; star(g, x, y, 2 + k * 3.6, 0.28, 4, 0); fill(g, '#fffbe0'); }

  drawAtelier(g, X, Y) {
    const W = T * 4, f = this.f;
    oval(g, X + W / 2, Y + T * 3 - 2, W * 0.56, 12); fill(g, 'rgba(10,6,30,0.22)');
    g.fillStyle = '#9a6a4a'; g.fillRect(X + W - 46, Y - 6, 18, 34);
    g.beginPath(); g.rect(X + 8, Y + 46, W - 16, T * 3 - 46); fill(g, grad(g, 0, Y + 46, 0, Y + T * 3, 0, '#fff1d0', 1, '#e2c79a')); line(g, '#6a4526', 3);
    g.beginPath(); for (const bx of [X + 9, X + W - 9, X + T * 2.05]) { g.moveTo(bx, Y + 56); g.lineTo(bx, Y + T * 3); } line(g, '#a9764a', 6);
    g.beginPath(); g.moveTo(X - 6, Y + 60); g.lineTo(X + W / 2, Y - 28); g.lineTo(X + W + 6, Y + 60); g.quadraticCurveTo(X + W / 2, Y + 44, X - 6, Y + 60); g.closePath(); fill(g, grad(g, 0, Y - 28, 0, Y + 58, 0, '#6a80d0', 1, '#33428a')); line(g, '#1c2152', 3);
    g.save(); g.clip(); for (let r = 0; r < 5; r++) for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(X + i * 18 - (r % 2) * 9, Y + r * 17 - 8, 9, 0.15 * PI, 0.85 * PI); line(g, 'rgba(20,28,80,0.4)', 1.6); } g.restore();
    star(g, X + W / 2, Y + 18, 14, 0.48); fill(g, '#ffd35c'); line(g, '#7a3f0a', 2);
    const dx = X + T, dy = Y + T * 3 - 56; g.beginPath(); g.moveTo(dx + 6, Y + T * 3); g.lineTo(dx + 6, dy + 18); g.arc(dx + T / 2, dy + 18, T / 2 - 6, PI, TAU); g.lineTo(dx + T - 6, Y + T * 3); g.closePath(); fill(g, '#8a5232'); line(g, '#3a1c0c', 3); oval(g, dx + T - 14, dy + 34, 3.4); fill(g, '#ffd35c');
    for (const wx of [X + T * 2.5, X + T * 3.35]) { glow(g, wx, Y + 92, 30, '#ffe080', 0.35); g.beginPath(); g.roundRect(wx - 14, Y + 76, 28, 30, [14, 14, 2, 2]); fill(g, '#ffe9a0'); line(g, '#6a4526', 3); g.beginPath(); g.moveTo(wx, Y + 76); g.lineTo(wx, Y + 106); g.moveTo(wx - 14, Y + 92); g.lineTo(wx + 14, Y + 92); line(g, '#6a4526', 2); g.fillStyle = '#9a6a3a'; g.fillRect(wx - 17, Y + 107, 34, 8); for (let i = 0; i < 4; i++) { oval(g, wx - 12 + i * 8, Y + 107 + sin(f * 0.04 + i) * 0.8, 3.6); fill(g, i % 2 ? '#ff8aa8' : '#ffd35c'); } }
    for (let i = 0; i < 4; i++) { const k = (f * 0.006 + i * 0.25) % 1; oval(g, X + W - 37 + sin(k * 6 + i) * 7, Y - 8 - k * 46, 5 + k * 9); fill(g, `rgba(240,245,255,${0.6 * (1 - k)})`); }
  }
}
