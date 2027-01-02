// data.js — 定義のまとめ役(素材・レシピ・効果・特性・敵・心得)。名前も数値もこのゲームのもの。
import { MATERIALS, CATS } from './data/materials.js';
import './data/enemies.js';
import { RECIPES, KEY_NEED } from './data/recipes.js';
export { EFFECTS, effText } from './data/effects.js';
export { ENEMIES } from './data/enemies.js';
export { MATERIALS, CATS, RECIPES, KEY_NEED };

export const ELEMS = [
  { id: 'fire', name: '火', color: '#ff7a4a' },
  { id: 'ice', name: '氷', color: '#63c7f2' },
  { id: 'bolt', name: '雷', color: '#f2cf3f' },
  { id: 'wind', name: '風', color: '#67d68a' },
];

export { TRAITS, TRAIT_POOLS, SIDE_TRAITS, CYCLE_TRAITS, SECRET_TRAITS, FUSIONS, fuse, meets, MAX_LV, levelable, lvOf, traitEff, traitDesc, levelsFrom } from './data/traits.js';

export const CAPS = [100, 200, 300, 400, 500, 600, 700, 850, 999];

// ---- 錬金の心得。ch = 物語のこの章(倒した主の数)から現れる ----
export const SKILLS = [];
const S = (id, name, desc, cost, ch, eff, req, group) => SKILLS.push({ id, name, desc, cost, ch, eff, req, group });
[100, 180, 260, 340, 440, 540, 660, 800].forEach((cost, i) => S(`cap${i + 1}`, `品質上限 ${CAPS[i + 1]}`, `調合と採取の品質が ${CAPS[i + 1]} まで伸びる`, cost, i + 1, { cap: CAPS[i + 1] }, i ? `cap${i}` : null, 'cap'));
export const START_RECIPES = ['neutral', 'paper', 'plank'];
const ideaTargets = new Set(Object.values(RECIPES).flatMap(r => r.rings.filter(g => g.k === 'idea').map(g => g.v[0])));
const KIND_COST = { material: 8, item: 10, weapon: 18, armor: 18, charm: 15, tool: 12 };
for (const [id, r] of Object.entries(RECIPES)) {
  if (r.kind === 'key' || r.kind === 'explore' || r.unlock || r.spark || r.secret || START_RECIPES.includes(id) || ideaTargets.has(id)) continue;
  S('r_' + id, r.name, 'レシピを覚える', KIND_COST[r.kind] + r.tier * 9, r.tier, { recipe: id }, null, r.kind);
}
const util = (id, name, desc, costs, chs, eff) => costs.forEach((c, i) => S(id + (i + 1), name + (i ? ` ${i + 1}` : ''), desc, c, chs[i], eff, i ? id + i : null, 'art'));
util('uses', '投入回数+1', '調合で入れられる数が増える', [30, 90, 200, 320], [0, 2, 4, 6], { uses: 1 });
util('gq', '目利き', '採取の品質+10%', [25, 80, 170], [0, 3, 6], { gq: 0.1 });
util('gn', '手際よし', '採れる数+1', [40, 150], [1, 5], { gn: 1 });
util('sp', '学びの心', '得るSP+20%', [40, 120, 240], [1, 3, 6], { sp: 0.2 });
util('make', '大釜の知恵', '中間素材のできる数+1', [70, 220], [2, 6], { make: 1 });
util('pouch', '道具袋', '戦闘に持っていける道具+1', [60, 180], [2, 5], { pouch: 1 });
util('shop', '値切り上手', 'よろず屋の値段が10%安くなる', [80, 200], [2, 5], { shop: 0.1 });
util('atk', '研いだ技', 'ユノの攻撃+2', [50, 150, 300], [1, 4, 7], { atk: 2 });
util('vit', '鍛えた体', 'ユノの体力+40・防御+2', [60, 200], [2, 6], { hp: 40, def: 2 });
util('great', '仕上げの技', '大成功に必要な「上限を超える分」が10減る', [70, 200], [2, 5], { great: 10 });
util('trait', '受けつぐ手', '特性の枠+1', [110, 300], [3, 7], { slot: 1 });
S('rebuild', 'リビルド', '作った品に、残った投入回数の分だけ素材を足せる', 60, 1, { rebuild: true }, null, 'art');

export const START = {
  recipes: START_RECIPES,
  items: [['dew', 35, 4], ['sunleaf', 35, 4], ['twig', 35, 3], ['pebble', 35, 3], ['redberry', 30, 2], ['flint', 30, 2]],
};
