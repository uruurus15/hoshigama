// world.js — 地方と地図。地図は種から毎回同じ形に作る。
// ',' 地面 '.' 道 'T' 高い物 '#' 岩壁 '~' 水 'G' 仕掛け 'P' 旅の灯柱 'B' 主 'E' 敵 'b t r w' 採取 '>' 出入口 'H h' 工房
import { MATERIALS } from './data.js';
import { REGION_ENEMIES, BOSS_IDS, ELITE_IDS } from './data/enemies.js';
import { SIDE_TIER } from './data/materials.js';
import { HIDDEN, hiddenId } from './data/hidden_materials.js';
import { GATE_KIND, DEVICES, GUARDS } from './gates.js';

export const REGIONS = [];
export const AREAS = {};

const R = (tier, key, name, theme, maps) => ({ tier, key, name, theme, maps });
const DEF = [
  R(0, 'plank', '風見の丘', 'hill', ['風見の丘 ふもと', '風車の坂道', 'どんぐり広場', '丘の泉の谷']),
  R(1, 'lantern', '露の森', 'forest', ['露の森 入口', '苔むす小道', '霧の古樹', '木もれ日の隠れ泉']),
  R(2, 'raft', '鏡ヶ湖', 'lake', ['鏡ヶ湖の岸辺', '葦の浮島', '湖底へ続く桟橋', '貝がらの入り江']),
  R(3, 'boots', '灯らずの鉱山', 'mine', ['鉱山の坑口', '深い坑道', '火の落盤跡', '水晶の抜け道']),
  R(4, 'veil', 'からくれ砂丘', 'desert', ['砂丘の入口', '埋もれた街道', '王の墓所', '甘露の泉']),
  R(5, 'bell', '硝子の庭', 'glass', ['硝子の庭 外苑', '鳴り石の回廊', '女王の温室', '温室の裏庭']),
  R(6, 'ember', '白雪の峰', 'snow', ['峰のふもと', '凍った滝道', '大獣のねぐら', '雪下の洞']),
  R(7, 'charmfire', '赤火の山', 'volcano', ['山すその灰原', '溶岩の橋道', '竜の火口', '熱泉の谷']),
  R(8, 'starkey', '星見の塔', 'tower', ['塔の前庭', '星の書庫', '星喰いの頂', '忘れられた天文台']),
];

// 寄り道の地方: host の2枚目の地図の上へ分かれる
const SIDE_DEF = [
  [0, '星降り草原', 'meadow', ['星降りの野', '流れ星の丘'], 'stars'],
  [2, '朽ち船の入り江', 'lake', ['座礁の浜', '沈船の甲板'], 'wreck'],
  [3, '化石の谷', 'desert', ['骨の谷道', '王獣の墓穴'], 'fossil'],
  [4, '蜃気楼の市跡', 'desert', ['幻の市門', '砂の商館'], 'mirage'],
  [5, '月影の竹林', 'forest', ['竹の小道', '月見の庵跡'], 'bamboo'],
  [6, '湯けむりの隠れ里', 'snow', ['雪の湯道', '秘湯の岩場'], 'onsen'],
  [7, '地底の大樹', 'mine', ['根の回廊', '大樹の空洞'], 'root'],
  [8, '雲の浮き島', 'glass', ['雲の階段', '雲主の座'], 'cloud'],
];

const rng = seed => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** 地図を作る。gate があると右側を仕切り、道の2マスだけ仕掛けにする */
function build({ w, h, seed, kind, gate, boss, exits }) {
  const r = rng(seed), m = Array.from({ length: h }, () => Array(w).fill(','));
  const set = (x, y, c) => { if (x > 0 && y > 0 && x < w - 1 && y < h - 1) m[y][x] = c; };
  const solid = kind === 'mine' || kind === 'tower' || kind === 'volcano' ? '#' : 'T';
  for (let x = 0; x < w; x++) m[0][x] = m[h - 1][x] = solid;
  for (let y = 0; y < h; y++) m[y][0] = m[y][w - 1] = solid;
  // 林・岩場・池をまばらな塊で置く
  const blob = (c, rad) => { const cx = 2 + r() * (w - 4), cy = 2 + r() * (h - 4); for (let y = -4; y <= 4; y++) for (let x = -5; x <= 5; x++) if (Math.hypot(x / 1.3, y) < rad * (0.7 + r() * 0.5)) set(Math.round(cx + x), Math.round(cy + y), c); };
  for (let i = 0; i < w * h / 55; i++) blob(solid, 1 + r() * 1.3);
  const water = { lake: 8, hill: 2, forest: 3, mine: 2, desert: 1, glass: 3, snow: 2, volcano: 1, tower: 2 }[kind] || 2;
  for (let i = 0; i < water; i++) blob('~', 1.3 + r() * (kind === 'lake' ? 2.2 : 1));

  const mid = Math.floor(h / 2);
  const at = { left: [0, mid], right: [w - 1, mid], top: [Math.floor(w / 2) - 3, 0], bottom: [Math.floor(w / 2) - 3, h - 1] };
  const inward = ([x, y]) => [x === 0 ? 1 : x === w - 1 ? w - 2 : x, y === 0 ? 1 : y === h - 1 ? h - 2 : y];
  // 道: ふらふら歩いて中心と各出入口をつなぐ
  const carve = (from, to) => {
    let [x, y] = from; const [tx, ty] = to;
    for (let n = 0; n < 600 && (x !== tx || y !== ty); n++) {
      set(x, y, '.');
      const dx = Math.sign(tx - x), dy = Math.sign(ty - y);
      if (dx && (!dy || r() < 0.65)) x += dx; else y += dy;
      if (r() < 0.14 && dx && y > 2 && y < h - 3) { set(x, y, '.'); y += r() < 0.5 ? 1 : -1; }
    }
    set(tx, ty, '.');
  };
  const gx = gate ? w - 9 : 0;
  const hub = [Math.floor((gate ? gx : w) / 2), mid];
  for (const e of exits) if (!(gate && e.side === 'right')) carve(hub, inward(at[e.side]));
  if (gate) {
    // 仕切り: 橋と筏は川と湖、熱よけの靴は溶岩の川、ほかは壁
    const wall = gate === 'plank' || gate === 'raft' ? '~' : gate === 'boots' ? 'Z' : solid;
    for (let y = 1; y < h - 1; y++) { m[y][gx] = wall; m[y][gx + 1] = wall; }
    carve(hub, [gx - 1, mid]);
    for (const y of [mid, mid + 1]) { m[y][gx] = 'G'; m[y][gx + 1] = 'G'; }
    for (let y = -1; y <= 2; y++) { set(gx - 1, mid + y, '.'); set(gx + 2, mid + y, '.'); }
    carve([gx + 2, mid], [w - 2, mid]);
  }
  // 行き止まりの寄り道: 道を端まで伸ばし、先に宝箱を置く
  const corners = [[3, 3], [w - 4, h - 4], [w - 4, 3], [3, h - 4]].filter(([x]) => !gate || x < gx - 2);
  const first = Math.floor(r() * corners.length), branches = [corners[first], corners[(first + 1) % corners.length]].slice(0, w >= 30 ? 2 : 1);
  for (const [x, y] of branches) { carve(hub, [x, y]); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) set(x + dx, y + dy, '.'); }
  for (const [x, y] of branches) set(x, y, 'C');
  for (const e of exits) { const [x, y] = at[e.side]; m[y][x] = '>'; }

  const start = inward(at[exits[0].side]);
  const reachable = () => {
    const seen = new Set([start.join()]), q = [start];
    for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; for (const [dx, dy] of D4) { const nx = x + dx, ny = y + dy, c = m[ny]?.[nx]; if ((c === ',' || c === '.' || (c === 'G')) && !seen.has(nx + ',' + ny)) { seen.add(nx + ',' + ny); q.push([nx, ny]); } } }
    return q;
  };
  // 置き物は、まわり8マスが歩ける所にだけ(置いても道がふさがらない)
  const open8 = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (m[y + dy][x + dx] !== ',' && m[y + dy][x + dx] !== '.') return false; return true; };
  // 岩場の中にも置き場所ができるよう、道のわきを少し広げる
  for (const [x, y] of reachable()) if (m[y][x] === '.' && r() < 0.3) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (m[y + dy]?.[x + dx] !== 'G' && !(gate && (x + dx === gx || x + dx === gx + 1))) if (m[y + dy]?.[x + dx] === solid || m[y + dy]?.[x + dx] === '~') set(x + dx, y + dy, ',');
  const free = () => reachable().filter(([x, y]) => m[y][x] === ',' && x > 1 && y > 1 && x < w - 2 && y < h - 2 && open8(x, y));
  const place = (c, n, far, list = free()) => {
    let done = 0;
    for (let tries = 0; done < n && tries < 400 && list.length; tries++) {
      const [x, y] = list[Math.floor(r() * list.length)];
      if (m[y][x] !== ',' || !open8(x, y)) continue;
      let ok = true; for (let dy = -far; dy <= far && ok; dy++) for (let dx = -far; dx <= far; dx++) if ('btrwEPBC>'.includes(m[y + dy]?.[x + dx] ?? ',')) { ok = false; break; }
      if (!ok) continue;
      m[y][x] = c; done++;
    }
    return done;
  };
  const left = ([x]) => !gate || x < gx - 1;
  const dist = ([x, y]) => Math.abs(x - start[0]) + Math.abs(y - start[1]);
  if (!place('P', 1, 1, free().filter(p => dist(p) < 9 && left(p)))) place('P', 1, 0, free().filter(left));
  if (boss) { if (!place('B', 1, 2, free().filter(([x]) => x > w * 0.6))) place('B', 1, 0, free().sort((a, b) => dist(b) - dist(a)).slice(0, 8)); }
  // 採取点: 仕掛けの手前に4種を必ず
  for (const c of 'btrw') {
    const shore = () => free().filter(p => left(p));
    if (!place(c, 1, 2, shore())) place(c, 1, 0, shore());
  }
  const wild = () => free().filter(p => dist(p) > 6);
  const foes = place('E', Math.round(w * h / 100), 2, wild());
  if (foes < 4) place('E', 4 - foes, 1, wild());
  for (const c of 'btrw') {
    place(c, Math.round(w * h / 110), 2);
  }
  // 関門の仕掛け(灯籠・鳴り石・レバーと手引きの石碑、番人の立つ所)。仕掛けの手前に置く
  if (gate) {
    const put = (c, n) => {
      for (let i = 0; i < n; i++) {
        const near = () => free().filter(p => left(p) && p[0] > 2 && p[1] > 2 && p[1] < h - 3);
        if (!place(c, 1, 2, near()) && !place(c, 1, 1, near()) && !place(c, 1, 0, near())) throw new Error(`仕掛けが置けない: ${gate} ${c}`);
      }
    };
    const kind = GATE_KIND[gate];
    if (kind === 'lanterns' || kind === 'chime' || kind === 'levers') { put('Q', 1); put('D', DEVICES[gate]); }
    if (kind === 'guards') put('M', GUARDS);
  }
  return { map: m.map(row => row.join('')), exits: exits.map(e => ({ ...e, x: at[e.side][0], y: at[e.side][1] })) };
}

// ---- 町 ----
function town() {
  const w = 26, h = 16, g = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => (!x || !y || x === w - 1 || y === h - 1 ? 'T' : ',')));
  const put = (x, y, s) => [...s].forEach((c, i) => { g[y][x + i] = c; });
  for (let y = 2; y < 5; y++) put(3, y, 'HHHH'); g[4][4] = 'h';
  g[5][4] = '.'; put(4, 6, '.'.repeat(21)); g[6][w - 1] = '>'; for (let y = 7; y < 12; y++) g[y][12] = '.';
  for (const [x, y, c] of [[10, 2, 'b'], [16, 2, 't'], [18, 4, 'b'], [2, 8, 'b'], [2, 12, 't'], [7, 11, 'r'], [16, 12, 'w'], [7, 8, 'P']]) g[y][x] = c;
  for (const [x, y] of [[18, 9], [19, 9], [20, 9], [21, 9], [17, 10], [18, 10], [19, 10], [20, 10], [21, 10], [22, 10], [17, 11], [18, 11], [19, 11], [20, 11], [21, 11], [19, 12], [20, 12]]) g[y][x] = '~';
  for (const [x, y] of [[9, 9], [9, 10], [22, 2], [23, 2], [23, 3], [14, 14], [5, 14], [15, 8], [22, 13]]) g[y][x] = 'T';
  return { map: g.map(r => r.join('')), exits: [{ side: 'right', id: 'east', to: 'r0m0', entry: 'west', x: w - 1, y: 6 }] };
}

// ---- 全地図を作る ----
const mats = tier => Object.entries(MATERIALS).filter(([, m]) => m.tier === tier && !m.source).map(([id]) => id);
const NODE_CATS = { bush: ['plant', 'fiber', 'bug', 'medic'], tree: ['wood', 'nut', 'bug', 'part'], rock: ['stone', 'ore', 'gem', 'powder', 'part'], water: ['water', 'fish'] };
const QRANGE = [[20, 45], [45, 105], [90, 190], [160, 280], [240, 380], [320, 470], [400, 570], [500, 710], [620, 850]];
export const NODE_TOOL = { bush: 'sickle', tree: 'axe', rock: 'axe', water: 'net' };

/** 地図ごとの採取表。道具なし = よくある品、道具あり = その地方の全部。cycle = 2周目以降だけの品。hidden = 寄り道の奥の地図の隠し採取ポイントの品 */
function nodeTables(tier, mapIdx, only = [], sideNo = null) {
  const all = mats(tier), out = {};
  const cyc = Object.keys(MATERIALS).filter(k => MATERIALS[k].source === 'cycle' && MATERIALS[k].tier === tier);
  for (const [type, cats] of Object.entries(NODE_CATS)) {
    let list = all.filter(id => MATERIALS[id].cats.some(c => cats.includes(c)));
    if (!list.length) list = mats(Math.max(0, tier - 1)).filter(id => MATERIALS[id].cats.some(c => cats.includes(c)));
    const rot = list.map((_, i) => list[(i + mapIdx * 2) % list.length]);
    const common = rot.slice(0, Math.max(2, Math.ceil(rot.length * 0.6)));
    out[type] = { none: [...common, ...common.slice(0, 2)], [NODE_TOOL[type]]: [...list, ...common], cycle: cyc.filter(id => MATERIALS[id].cats.some(c => cats.includes(c))) };
  }
  // 隠し採取ポイント: 寄り道の奥の地図(m1)の、決まった採取点にだけ付く
  if (sideNo !== null) for (const def of HIDDEN.filter(h => h.side === sideNo)) out[def.node].hidden = [hiddenId(def.side)];
  // この地図でしか採れない素材は、合う採取点ひとつに足す(cycle の欄・hidden の欄には入れない)
  for (const id of only) {
    const type = ['water', 'rock', 'tree', 'bush'].find(t => MATERIALS[id].cats.some(c => NODE_CATS[t].includes(c))) || 'bush';
    for (const [k, l] of Object.entries(out[type])) if (k !== 'cycle' && k !== 'hidden') l.push(id);
  }
  return out;
}

AREAS.atelier = { id: 'atelier', name: 'アトリエの村', region: 0, tier: 0, theme: 'meadow', q: QRANGE[0], nodes: nodeTables(0, 0), enemies: [], ...town() };
REGIONS.push({ name: 'アトリエの村', maps: ['atelier'], tier: 0 });
DEF.forEach((def, ri) => {
  const ids = def.maps.map((_, i) => `r${ri}m${i}`);
  REGIONS.push({ name: def.name, maps: ids, tier: def.tier, key: def.key });
  def.maps.forEach((name, i) => {
    const exits = [];
    // 本道: m0(仕掛け) → m1 → m2(主) → 次の地方。m3 は m1 の下の寄り道
    if (i === 0) {
      exits.push(ri === 0 ? { side: 'left', id: 'west', to: 'atelier', entry: 'east' } : { side: 'left', id: 'west', to: `r${ri - 1}m2`, entry: 'east' });
      exits.push({ side: 'right', id: 'east', to: ids[1], entry: 'west' });
    } else if (i === 1) {
      exits.push({ side: 'left', id: 'west', to: ids[0], entry: 'east' }, { side: 'right', id: 'east', to: ids[2], entry: 'west' });
      if (ids[3]) exits.push({ side: 'bottom', id: 'south', to: ids[3], entry: 'north' });
    } else if (i === 2) {
      exits.push({ side: 'left', id: 'west', to: ids[1], entry: 'east' });
      if (ri < DEF.length - 1) exits.push({ side: 'right', id: 'east', to: `r${ri + 1}m0`, entry: 'west', boss: BOSS_IDS[ri] });
    } else exits.push({ side: 'top', id: 'north', to: ids[1], entry: 'south' });
    const side = i === 1 ? SIDE_DEF.findIndex(d => d[0] === ri) : -1;
    if (side >= 0) exits.push({ side: 'top', id: 'north', to: `s${side}m0`, entry: 'south' });
    const only = Object.keys(MATERIALS).filter(k => MATERIALS[k].source === 'gather' && MATERIALS[k].tier === def.tier && +k.split('_')[1] % def.maps.length === i);
    const w = [30, 32, 30, 24][i] + (ri % 3) * 2, h = [17, 19, 18, 16][i] + (ri % 2) * 2;
    const built = build({ w, h, seed: 7919 * (ri + 1) + 131 * i + 5, kind: def.theme, gate: i === 0 ? def.key : null, boss: i === 2, exits });
    const pool = REGION_ENEMIES[def.tier], extra = i === 3 ? REGION_ENEMIES[Math.min(8, def.tier + 1)][0] : null;
    AREAS[ids[i]] = { id: ids[i], name, region: ri + 1, tier: def.tier, theme: def.theme, gate: i === 0 ? def.key : null, boss: i === 2 ? BOSS_IDS[ri] : null,
      q: QRANGE[def.tier].map(v => Math.round(v * (1 + (i === 3 ? 0.08 : i * 0.02)))), nodes: nodeTables(def.tier, i, only),
      enemies: [[pool[0]], [pool[1]], [pool[2]], [pool[3]], [pool[i % 4], pool[(i + 1) % 4]], ...(extra ? [[extra]] : [])], ...built };
  });
});

SIDE_DEF.forEach(([host, name, theme, maps, look], k) => {
  const ids = [`s${k}m0`, `s${k}m1`], tier = SIDE_TIER[k], region = REGIONS.length;
  REGIONS.push({ name, maps: ids, tier, side: true, host: host + 1 });
  maps.forEach((mapName, i) => {
    const exits = i ? [{ side: 'left', id: 'west', to: ids[0], entry: 'east' }] : [{ side: 'bottom', id: 'south', to: `r${host}m1`, entry: 'north' }, { side: 'right', id: 'east', to: ids[1], entry: 'west' }];
    const built = build({ w: 30, h: 18, seed: 5381 * (k + 1) + 97 * i + 11, kind: theme, gate: null, boss: i === 1, exits });
    const pool = REGION_ENEMIES[tier];
    AREAS[ids[i]] = { id: ids[i], name: mapName, region, tier, theme, look, sideNo: k, gate: null, boss: null, elite: i === 1 ? ELITE_IDS[k] : null,
      q: QRANGE[tier].map(v => Math.round(v * 1.1)), nodes: nodeTables(tier, i + 1, [`s${k}_${i * 2}`, `s${k}_${i * 2 + 1}`], i === 1 ? k : null),
      enemies: [[pool[0], pool[1]], [pool[2]], [pool[3]], [pool[1], pool[3]]], ...built };
  });
});

// ---- 寄り道の入口の障害物。tile = 調べて開ける所、wall = まわりをふさぐもの ----
export const OBSTACLES = {
  R: { tool: 'bomb_key', wall: '#', name: 'ひびの入った大岩', open: '爆弾で大岩を吹き飛ばした。' },
  V: { tool: 'boots_key', wall: '#', name: 'つる草の下がる崖', open: '靴の爪を引っかけて、崖を登れるようになった。' },
  I: { tool: 'freeze_key', wall: 'W', name: '急流の水路', why: '流れが速すぎて、歩いても舟でも押し流されちゃう。', open: '急流が凍りついて、氷の道ができた。' },
  F: { tool: 'feather_key', wall: 'X', name: '風の吹き上げる裂け目', open: '羽が風をつかんだ。裂け目を飛びこえられる。' },
};
const SIDE_BARRIER = ['R', 'I', 'R', 'V', 'V', 'I', 'F', 'F'];
SIDE_DEF.forEach(([host], k) => {
  const a = AREAS[`r${host}m1`], exit = a.exits.find(e => e.to === `s${k}m0`), tile = SIDE_BARRIER[k], wall = OBSTACLES[tile].wall;
  const rows = a.map.map(r => [...r]);
  for (let y = 1; y <= 2; y++) for (let x = exit.x - 3; x <= exit.x + 3; x++) if (',.T#~'.includes(rows[y][x])) rows[y][x] = x === exit.x ? tile : wall;
  a.map = rows.map(r => r.join(''));
  a.barrier = tile;
});

// 朽ち船の入り江は海辺: 上が外海、下が砂浜。林はなく、浜には岩がころがる。'O' は沖のはて(通れない水)
for (const a of Object.values(AREAS)) {
  if (a.look !== 'wreck') continue;
  const rows = a.map.map(r => [...r]), h = rows.length, w = rows[0].length;
  const coast = x => Math.round(6.4 + Math.sin(x * 0.42) * 1.3 + Math.sin(x * 1.1) * 0.5);
  // 歩いて(水に入らずに)届く置き物。海を広げても、これは減らさない
  const reach = () => {
    const seen = new Set(), got = new Set(), q = [];
    rows.forEach((r, y) => r.forEach((c, x) => { if (c === '>') { q.push([x, y]); seen.add(x + ',' + y); } }));
    for (let i = 0; i < q.length; i++) for (const [dx, dy] of D4) {
      const x = q[i][0] + dx, y = q[i][1] + dy, c = rows[y]?.[x], k = x + ',' + y;
      if (!c || seen.has(k)) continue;
      if (',.>EB'.includes(c)) { seen.add(k); q.push([x, y]); } else if (!'T#~O'.includes(c)) got.add(k);
    }
    return got.size * 1000 + q.filter(([x, y]) => 'EB>'.includes(rows[y][x])).length;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = rows[y][x], edge = x === 0 || y === 0 || x === w - 1 || y === h - 1, sea = y <= coast(x);
    if (edge) { if (c !== '>') rows[y][x] = sea ? 'O' : '#'; } else if ((c === 'T' || c === '#') && sea) rows[y][x] = '~';
    else if (c === 'T') rows[y][x] = (x * 7 + y * 13) % 5 ? ',' : '#';
  }
  let before = reach();
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (rows[y][x] !== ',' || y > coast(x)) continue;
    rows[y][x] = '~';
    if (reach() !== before) rows[y][x] = ',';
  }
  a.map = rows.map(r => r.join(''));
}

// 雲の階段: 地上は曲がりくねった高台で3つに分かれる。雲の段を上り、高台の上を渡って向こう側へ下りる。
// 地上と雲の上は同じ座標。階段は、地上の足もとと、その真上3マスの雲の上を結ぶ
{
  const W = 30, H = 18, make = (fill, edge) => Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (x === 0 || y === 0 || x === W - 1 || y === H - 1 ? edge : fill)));
  const put = (m, c, ...at) => at.forEach(([x, y]) => (m[y][x] = c));
  const line = (pts, f) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 || 1; for (let k = 0; k <= n; k++) f(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), i); } };
  const a = AREAS.s7m0, g = make(',', 'T');
  // 仕切り。太さ2マスで、ところどころ林や大岩に変わる
  const wall = pts => line(pts, (x, y) => { for (const [u, v] of [[0, 0], [1, 0], [0, 1]]) if (g[y + v]?.[x + u] !== undefined) g[y + v][x + u] = 'K'; });
  wall([[10, 0], [10, 3], [8, 6], [9, 8], [12, 9], [12, 11], [9, 13], [8, 15], [9, 17]]);
  wall([[12, 9], [15, 10], [18, 9], [21, 9], [21, 6], [22, 4], [23, 2], [23, 0]]);
  for (const [x0, y0, x1, y1] of [[6, 1, 9, 2], [7, 14, 8, 16], [16, 11, 18, 12], [24, 1, 26, 2]]) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (g[y][x] === ',') g[y][x] = 'T';
  for (const [x, y] of [[7, 6], [13, 12], [22, 7], [22, 8], [11, 14]]) g[y][x] = '#';
  line([[4, 16], [4, 11], [5, 9]], (x, y) => (g[y][x] = '.'));
  line([[15, 7], [18, 7]], (x, y) => (g[y][x] = '.'));
  line([[24, 12], [27, 12], [27, 9], [28, 9]], (x, y) => (g[y][x] = '.'));
  put(g, '~', [1, 12], [2, 12], [2, 13], [3, 3], [13, 2], [14, 2], [13, 3], [26, 5], [27, 5], [27, 6], [18, 15], [19, 15], [20, 15]);
  put(g, 'T', [1, 1], [2, 1], [1, 2], [27, 15], [28, 15], [28, 14], [12, 5], [28, 2], [27, 2]);
  put(g, 'P', [2, 10]); put(g, 'C', [2, 15]); put(g, 'b', [2, 5]); put(g, 't', [17, 2]); put(g, 'r', [15, 14]); put(g, 'w', [25, 7]);
  put(g, 'b', [14, 16]); put(g, 't', [26, 9]); put(g, 'E', [6, 12], [13, 6], [19, 3], [17, 14], [24, 15]);
  const ex = [{ id: 'south', x: 4, y: H - 1, to: 'r8m1', entry: 'north' }, { id: 'east', x: W - 1, y: 9, to: 's7m1', entry: 'west' }];
  put(g, '>', [4, H - 1], [W - 1, 9]);
  // 雲の上: 道が2本。'O' は空(落ちるので歩けない)
  const s = make('O', 'O'), sx = [];
  const puff = (pts, r) => line(pts, (cx, cy) => { for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) if (x > 0 && y > 0 && x < W - 1 && y < H - 1 && Math.hypot(x - cx, (y - cy) * 1.2) <= r) s[y][x] = ','; });
  puff([[5, 5], [5, 3], [8, 2], [11, 4], [13, 3], [15, 4]], 1.5); puff([[5, 3]], 2.2); puff([[11, 4]], 1.9);
  puff([[19, 4], [20, 3], [23, 3], [26, 5], [26, 8], [24, 8]], 1.3); puff([[26, 5]], 2.2);
  const stairs = [['up1', 'a', 5, 8], ['down1', 'b', 15, 7], ['up2', 'c', 19, 7], ['down2', 'd', 24, 11]];
  for (const [down, up, x, y] of stairs) {
    g[y][x] = '>'; ex.push({ id: down, x, y, to: 's7m2', entry: up, stair: 'up' });
    for (let k = 1; k <= 3; k++) { g[y - k][x] = 'N'; s[y - 3 + k][x] = 'O'; }
    g[y + 1][x] = '.';
    s[y - 3][x] = '>'; sx.push({ id: up, x, y: y - 3, to: 's7m0', entry: down, stair: 'down' });
  }
  put(s, 'O', [16, 4], [18, 4], [23, 8]); // 階段の陰の、行き止まりの1マス
  a.map = g.map(r => r.join('')); a.exits = ex;
  put(s, 'C', [27, 5]); put(s, 'P', [6, 2]); put(s, 'b', [3, 3]); put(s, 't', [11, 5]); put(s, 'r', [20, 2]); put(s, 'w', [27, 7]);
  put(s, 'E', [9, 2], [13, 3], [23, 3], [26, 6]);
  AREAS.s7m2 = { ...a, id: 's7m2', name: '雲の上の道', look: 'skyway', elite: null, map: s.map(r => r.join('')), exits: sx };
  REGIONS.find(r => r.maps.includes('s7m0')).maps.splice(1, 0, 's7m2');
}

// ---- 秘境: 物語に要らない寄り道。妖精の里と、灯りのない洞穴(2層) ----
{
  const node = only => Object.fromEntries(Object.entries(NODE_TOOL).map(([type, tool]) => [type, { none: only[type], [tool]: only[type], cycle: [] }]));
  const add = (id, name, host, def) => { AREAS[id] = { id, name, sideNo: null, gate: null, boss: null, elite: null, secret: true, ...def }; };
  const fairy = build({ w: 30, h: 18, seed: 41011, kind: 'forest', gate: null, boss: false, exits: [{ side: 'bottom', id: 'south', to: 'r1m1', entry: 'hollow' }] });
  add('f0', '妖精の里', 1, { region: REGIONS.length, tier: 4, theme: 'forest', look: 'fairy', q: [300, 470], enemies: [],
    nodes: node({ bush: ['fa_petal', 'fa_dust'], tree: ['fa_nut', 'fa_nut', 'fa_dust'], rock: ['fa_dust'], water: ['fa_dew'] }), map: fairy.map.map(r => r.replace(/E/g, ',')), exits: fairy.exits });
  REGIONS.push({ name: '妖精の里', maps: ['f0'], tier: 4, side: true, secret: true, host: 2 });
  const deep = node({ bush: ['ab_shroom'], tree: ['ab_bone'], rock: ['ab_crystal', 'ab_ore'], water: ['ab_water'] }), foes = REGION_ENEMIES[8];
  const cave = (id, name, seed, exits) => {
    const built = build({ w: 34, h: 22, seed, kind: 'mine', gate: null, boss: false, exits });
    add(id, name, 0, { region: REGIONS.length, tier: 8, theme: 'mine', look: 'abyss', dark: true, deep: true, q: QRANGE[8], nodes: deep,
      enemies: [[foes[0], foes[1]], [foes[2], foes[3]], [foes[1], foes[2]], [foes[3], foes[0], foes[1]]], ...built });
  };
  cave('c0', '灯りのない洞穴', 52021, [{ side: 'bottom', id: 'south', to: 'r0m3', entry: 'cave' }, { side: 'top', id: 'north', to: 'c1', entry: 'south' }]);
  cave('c1', '洞穴の底', 63031, [{ side: 'bottom', id: 'south', to: 'c0', entry: 'north' }]);
  AREAS.c0.chestTier = 8;
  REGIONS.push({ name: '灯りのない洞穴', maps: ['c0', 'c1'], tier: 8, side: true, secret: true, host: 1 });
}

// 風車の坂道: 石垣の段を2本。道の所は石段になって上れる
{
  const a = AREAS.r0m1, rows = a.map.map(r => [...r]);
  for (const y of [6, 13]) for (let x = 1; x < rows[0].length - 1; x++) {
    if (!',T#~'.includes(rows[y][x])) continue;
    const before = reached(rows), c = rows[y][x];
    rows[y][x] = 'K';
    if (reached(rows) < before) rows[y][x] = c;
  }
  a.map = rows.map(r => r.join(''));
}

// 地図の名前に合う景色。置き物は 'N' 3マス(通れない)。[種類, 数]
const SETS = {
  r0m2: [['oak', 2]], r1m2: [['elder', 2]], r1m3: [['spring', 1]],
  r3m0: [['adit', 1]], r3m2: [['collapse', 3]], r3m3: [['crystal', 4]], r4m2: [['tomb', 3]], r4m3: [['fountain', 1]],
  r5m1: [['chime', 4]], r5m2: [['greenhouse', 2]], r5m3: [['greenhouse', 1]], r6m2: [['den', 2]], r6m3: [['snowcave', 2]],
  r7m2: [['crater', 2]], r7m3: [['hotspring', 3]], r8m1: [['books', 4]], r8m2: [['peak', 2]], r8m3: [['observatory', 1]],
  f0: [['shroomhouse', 4], ['fairyring', 1]],
  r0m3: [['cavemouth', 1], ['spring', 2]], r1m1: [['hollowtree', 1]],
  s3m1: [['market', 2]], s5m1: [['hotspring', 2]], s6m1: [['hollow', 2]], s7m1: [['throne', 1]],
};
/** 歩いて届くもの。景色を足しても、これは減らさない */
function reached(rows) {
  const seen = new Set(), got = new Set(), q = [];
  rows.forEach((r, y) => r.forEach((c, x) => { if (c === '>') { q.push([x, y]); seen.add(x + ',' + y); } }));
  let n = 0;
  for (let i = 0; i < q.length; i++) for (const [dx, dy] of D4) {
    const x = q[i][0] + dx, y = q[i][1] + dy, c = rows[y]?.[x], k = x + ',' + y;
    if (!c || seen.has(k)) continue;
    if (',.>EBG'.includes(c)) { seen.add(k); q.push([x, y]); if (c !== ',' && c !== '.') n++; } else if (!'T#~ONZXK'.includes(c)) got.add(k);
  }
  return got.size * 1000 + n;
}
for (const [id, list] of Object.entries(SETS)) {
  const a = AREAS[id], rows = a.map.map(r => [...r]), h = rows.length, w = rows[0].length, placed = [];
  a.pieces = [];
  for (const [kind, n] of list) for (let i = 0; i < n; i++) {
    const cand = [];
    for (let y = 4; y < h - 2; y++) for (let x = 3; x < w - 3; x++) {
      // 調べる穴と洞穴の口は、手前に立てる地面が要る
      if ((kind === 'hollowtree' || kind === 'cavemouth') && !(',.'.includes(rows[y + 1][x]) && ',.'.includes(rows[y + 2]?.[x] ?? '#'))) continue;
      if (![-1, 0, 1].every(dx => ',T#'.includes(rows[y][x + dx])) || ![-1, 0, 1].every(dx => !'>PGC'.includes(rows[y + 1][x + dx]))) continue;
      if (placed.some(([px, py]) => Math.abs(px - x) < 5 && Math.abs(py - y) < 4)) continue;
      // 互いに離し、地図のあちこちに散らす
      const far = placed.length ? Math.min(...placed.map(([px, py]) => Math.abs(px - x) + Math.abs(py - y))) : 30 - Math.abs(x - w / 2) - Math.abs(y - h / 2);
      cand.push([x, y, Math.min(far, 14) + ((x * 31 + y * 17) % 7) / 10]);
    }
    cand.sort((p, q) => q[2] - p[2]);
    for (const [x, y] of cand) {
      const before = reached(rows), keep = rows[y].slice(x - 1, x + 2);
      for (let dx = -1; dx <= 1; dx++) rows[y][x + dx] = 'N';
      if (reached(rows) >= before) { placed.push([x, y]); a.pieces.push([x, y, kind]); break; }
      rows[y].splice(x - 1, 3, ...keep);
    }
  }
  a.map = rows.map(r => r.join(''));
}
// 調べる穴('Y')と洞穴の口('>')は、置き物の真ん中。手前の2マスは必ず歩けるようにする
for (const [id, kind, tile, exit] of [['r1m1', 'hollowtree', 'Y', { id: 'hollow', to: 'f0', entry: 'south' }], ['r0m3', 'cavemouth', '>', { id: 'cave', to: 'c0', entry: 'south' }]]) {
  const a = AREAS[id], rows = a.map.map(r => [...r]), [x, y] = a.pieces.find(p => p[2] === kind);
  rows[y][x] = tile; rows[y + 1][x] = ','; rows[y + 2][x] = ',';
  a.map = rows.map(r => r.join('')); a.exits = [...a.exits, { ...exit, x, y }];
}
// 溶岩の橋道: 道を横切る溶岩の流れ(熱よけの靴があれば歩ける)
{
  const a = AREAS.r7m1, rows = a.map.map(r => [...r]);
  // 道が縦に走る列は避けて、3か所に流す
  const along = x => rows.filter(r => r[x] === '.' || r[x + 1] === '.').length, xs = [];
  for (const [lo, hi] of [[4, 10], [14, 21], [23, rows[0].length - 5]]) { let best = lo; for (let x = lo; x <= hi; x++) if (along(x) < along(best)) best = x; xs.push(best); }
  for (const x0 of xs) for (let y = 1; y < rows.length - 1; y++) for (let x = x0; x < x0 + 2; x++) {
    if (!',T#'.includes(rows[y][x])) continue;
    const before = reached(rows), c = rows[y][x];
    rows[y][x] = 'Z';
    if (reached(rows) < before) rows[y][x] = c;
  }
  a.map = rows.map(r => r.join(''));
}

// 灯台(湖)と沈んだ船(沈船の入り江)は、広い水の中に置く。'L' は水の上の目印(通れない)
for (const a of Object.values(AREAS)) {
  const look = a.look || a.theme; if (look !== 'lake' && look !== 'wreck') continue;
  const rows = a.map.map(r => [...r]), wet = (x, y) => rows[y]?.[x] === '~', found = [];
  const cand = [];
  for (let y = 4; y < rows.length - 2; y++) for (let x = 3; x < rows[0].length - 3; x++) {
    if (![-1, 0, 1].every(dx => wet(x + dx, y))) continue;
    let n = 0; for (let dy = -2; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) n += wet(x + dx, y + dy);
    if (n >= 9) cand.push([x, y, n]);
  }
  cand.sort((p, q) => q[2] - p[2] || p[1] - q[1] || p[0] - q[0]);
  for (const [x, y] of cand) if (found.length < 2 && found.every(([ox, oy]) => Math.abs(ox - x) + Math.abs(oy - y) > 9)) { found.push([x, y]); for (let dx = -1; dx <= 1; dx++) rows[y][x + dx] = 'L'; }
  a.map = rows.map(r => r.join(''));
}

// 複製釜: からくれ砂丘の寄り道の奥に置く
{
  const a = AREAS.r4m3, rows = a.map.map(r => [...r]);
  const cy = rows.findIndex(r => r.includes('C')), cx = rows[cy].indexOf('C');
  const [x, y] = [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]].find(([x, y]) => ',.'.includes(rows[y][x]));
  rows[y][x] = 'U'; a.map = rows.map(r => r.join(''));
}

// どの地図も平らなままにしない: 曲がりくねった高台('K')で道を折り返させ、通れなくなる所にだけ石段の抜け道を開ける
for (const a of Object.values(AREAS)) {
  if (['atelier', 'r0m1', 's7m0', 's7m2'].includes(a.id)) continue;
  const rows = a.map.map(r => [...r]), h = rows.length, w = rows[0].length;
  const r = rng([...a.id].reduce((n, c) => n * 131 + c.charCodeAt(0), 7));
  const at = (x, y) => rows[y]?.[x], solid = c => c === undefined || 'T#~HhPCXUZDQWLONKMbtrwRVIFY'.includes(c);
  const near = (x, y, set, d) => { for (let v = -d; v <= d; v++) for (let u = -d; u <= d; u++) if (set.includes(at(x + u, y + v) ?? ' ')) return true; return false; };
  // 歩いて届くもの(1つの出入口から、関門は開いたとして。品がなくても通れる所だけ)。出入口どうしが切れないことも見る
  const targets = () => {
    const seen = new Set(), got = new Set(), q = [];
    const e = a.exits[0]; q.push([e.x, e.y]); seen.add(e.x + ',' + e.y); got.add(e.x + ',' + e.y);
    for (let i = 0; i < q.length; i++) for (const [dx, dy] of D4) {
      const x = q[i][0] + dx, y = q[i][1] + dy, c = at(x, y), k = x + ',' + y;
      if (c === undefined || seen.has(k)) continue;
      if (!solid(c)) { seen.add(k); q.push([x, y]); if (c !== ',' && c !== '.') got.add(k); } else if ('PCUDQHhbtrwMRVIFY'.includes(c)) got.add(k);
    }
    return { got, seen };
  };
  const before = targets().got;
  const gx = a.gate ? rows.reduce((m, line) => Math.max(m, line.indexOf('G')), -1) : -9;
  const free = (x, y) => x > 0 && y > 0 && x < w - 1 && y < h - 1 && ',.T#'.includes(at(x, y))
    && !near(x, y, 'btrwPCBMDUQHhEN', 1) && !near(x, y, 'L', 2) && !near(x, y, '>GRVIFY', 2) && !(gx >= 0 && x >= gx - 2 && x <= gx + 3);
  const put = (x, y, c) => { for (const [u, v] of [[0, 0], [1, 0], [0, 1]]) if (free(x + u, y + v)) rows[y + v][x + u] = c; };
  const walk = (pts, c) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 || 1; for (let k = 0; k <= n; k++) put(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), c); } };
  // 縦に入れるか横に入れるかは地図ごと。両側から交互に伸ばして、道を S 字に折る
  const tall = r() < 0.65, long = tall ? w : h, short = tall ? h : w, n = tall ? (w >= 30 ? 3 : 2) : 2;
  const xy = (p, q) => (tall ? [Math.round(p), Math.round(q)] : [Math.round(q), Math.round(p)]);
  const first = r() < 0.5 ? 0 : 1;
  for (let i = 0; i < n; i++) {
    const from = (i + first) % 2, reach = short * (0.55 + r() * 0.25);
    let p = long * (i + 1) / (n + 1) + (r() - 0.5) * 3;
    const pts = [xy(p, from ? short - 1 : 0)];
    for (let k = 1; k <= 3; k++) { p = Math.max(3, Math.min(long - 4, p + (r() - 0.5) * 8)); pts.push(xy(p, from ? short - 1 - reach * k / 3 : reach * k / 3)); }
    walk(pts, 'K');
    // 途中から枝を1本
    const [bx, by] = pts[2], d = r() < 0.5 ? -1 : 1, len = 3 + r() * 4;
    walk(tall ? [[bx, by], [bx + d * len, by + Math.round((r() - 0.5) * 3)]] : [[bx, by], [bx + Math.round((r() - 0.5) * 3), by + d * len]], 'K');
    // ところどころは林や大岩に
    const [mx, my] = pts[1], other = r() < 0.5 ? 'T' : '#';
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (at(mx + u, my + v) === 'K') rows[my + v][mx + u] = other;
  }
  // 届かなくなったものがあれば、そこまでの高台を最小限だけ切り開く(幅2マス)
  a.steps = [];
  const wall = new Set(); // このあと開けてよいマス
  rows.forEach((line, y) => line.forEach((c, x) => { if ((c === 'K' || c === 'T' || c === '#') && ',.'.includes(a.map[y][x]) ) wall.add(x + ',' + y); else if (c === 'K') wall.add(x + ',' + y); }));
  for (let guard = 0; guard < 60; guard++) {
    const { got, seen } = targets(), lost = [...before].find(k => !got.has(k));
    if (!lost) break;
    const prev = new Map(), q = [...seen].map(k => [0, k]); for (const [, k] of q) prev.set(k, null);
    let goal = null;
    const [lx, ly] = lost.split(',').map(Number);
    while (q.length && !goal) {
      const [cost, k] = q.shift(), [x, y] = k.split(',').map(Number);
      for (const [dx, dy] of D4) {
        const X = x + dx, Y = y + dy, K = X + ',' + Y, c = at(X, Y);
        if (prev.has(K) || c === undefined) continue;
        if (X === lx && Y === ly) { prev.set(K, k); goal = k; break; }
        if (wall.has(K)) { prev.set(K, k); q.push([cost + 1, K]); } else if (!solid(c)) { prev.set(K, k); q.unshift([cost, K]); }
      }
      q.sort((p1, p2) => p1[0] - p2[0]);
    }
    if (!goal) throw new Error('抜け道が開けられない: ' + a.id + ' ' + lost);
    for (let k = goal; k; k = prev.get(k)) {
      if (!wall.has(k)) continue;
      const [x, y] = k.split(',').map(Number);
      for (const [u, v] of [[0, 0], [1, 0], [0, 1]]) { const key = (x + u) + ',' + (y + v); if ((u || v) && !wall.has(key)) continue; if ('KT#'.includes(at(x + u, y + v))) { if (at(x + u, y + v) === 'K') a.steps.push([x + u, y + v]); rows[y + v][x + u] = ','; wall.delete(key); } }
    }
  }
  // ぽつんと残った小さな岩は取る。石段は、両側に高台がある抜け道にだけ描く
  const done = new Set();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (rows[y][x] !== 'K' || done.has(x + ',' + y)) continue;
    const part = [[x, y]]; done.add(x + ',' + y);
    for (let i = 0; i < part.length; i++) for (const [dx, dy] of D4) { const X = part[i][0] + dx, Y = part[i][1] + dy; if (at(X, Y) === 'K' && !done.has(X + ',' + Y)) { done.add(X + ',' + Y); part.push([X, Y]); } }
    if (part.length < 4) for (const [X, Y] of part) rows[Y][X] = ',';
  }
  const beside = (x, y, dx, dy) => [1, 2].some(d => at(x + dx * d, y + dy * d) === 'K');
  a.steps = a.steps.filter(([x, y]) => (beside(x, y, -1, 0) && beside(x, y, 1, 0)) || (beside(x, y, 0, -1) && beside(x, y, 0, 1)));
  a.map = rows.map(l => l.join(''));
}

// 洞穴の底のいちばん奥: 天井の割れ目から光の差す採取点。ここだけは、ふつうの道具でも掘れる
{
  const a = AREAS.c1, e = a.exits[0], seen = new Set([e.x + ',' + e.y]), q = [[e.x, e.y]], nodes = [];
  for (let i = 0; i < q.length; i++) for (const [dx, dy] of D4) {
    const x = q[i][0] + dx, y = q[i][1] + dy, c = a.map[y]?.[x], k = x + ',' + y;
    if (!c || seen.has(k)) continue;
    seen.add(k);
    if (',.E'.includes(c)) q.push([x, y]); else if ('btrw'.includes(c)) nodes.push(k);
  }
  // 歩く順に並んでいるので、後ろほど奥
  a.soft = nodes.filter(k => +k.split(',')[1] < a.map.length / 2).slice(-3);
}

/** 章 = 地方。品を need 以上で作ると仕掛けが開き、主を倒すと次の上限の心得が現れる */
const GOALS = ['崩れた橋を直す', '濃い霧を晴らす', '湖を渡る', '熱い床を渡る', '砂嵐を防ぐ', '封じの扉を開ける', '厚い氷を融かす', '火の壁をくぐる', '塔の扉を開ける'];
export const CHAPTERS = DEF.map((d, i) => ({ title: i === 8 ? '最終章 星見の塔' : `第${'一二三四五六七八'[i]}章 ${d.name}`, key: d.key, boss: BOSS_IDS[i], area: `r${i}m2`, gateArea: `r${i}m0`, goal: GOALS[i] }));
