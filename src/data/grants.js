// grants.js — 中間素材の素材効果。特性とは別の枠で、装備・道具・仲間の部品に練りこむと働く。
// [効き目, 章0・品質100での値, 章ごとの伸び]
const G = {
  ingot: [['def', 4, 0.5], ['atk', 4, 0.5], ['brkE', 10, 0.25]],
  brick: [['def', 5, 0.5], ['guardUp', 6, 0.2], ['hp', 16, 0.6]],
  lumber: [['hp', 20, 0.6], ['regenE', 1, 0.2], ['atk', 3, 0.5]],
  cloth: [['def', 3, 0.5], ['resIce', 8, 0.2], ['resFire', 8, 0.2], ['spd', 2, 0.3]],
  leather: [['spd', 2, 0.35], ['hp', 14, 0.6], ['resBolt', 8, 0.2]],
  cord: [['ccStart', 1, 0.12], ['ccHit', 1, 0.08], ['allyUp', 6, 0.25]],
  paper: [['expUp', 8, 0.2], ['dropUp', 8, 0.2], ['resWind', 8, 0.2]],
  glass: [['critE', 4, 0.2], ['pierceE', 4, 0.2], ['rare', 8, 0.2]],
  oil: [['itemUp', 5, 0.25], ['upFire', 7, 0.25], ['gq', 4, 0.2]],
  medic: [['healUp', 8, 0.25], ['leech', 2, 0.15], ['noPoison', 25, 0.1]],
  spice: [['skillUp', 8, 0.25], ['upWind', 7, 0.25], ['noPara', 25, 0.1]],
  neutral: [['hp', 10, 0.6], ['def', 2, 0.5], ['gq', 4, 0.2]],
  core: [['atk', 6, 0.5], ['def', 6, 0.5], ['allyHp', 8, 0.25]],
  essence: [['itemUp', 7, 0.25], ['bossE', 6, 0.25], ['allyUp', 8, 0.25]],
  gem: [['critDmg', 8, 0.25], ['upIce', 7, 0.25], ['upBolt', 7, 0.25]],
  water: [['regenE', 1, 0.2], ['resFire', 8, 0.2], ['healUp', 6, 0.25]],
};
export function addGrants(recipes, hashOf) {
  for (const [id, r] of Object.entries(recipes)) {
    if (r.kind !== 'material') continue;
    const list = G[r.cats.find(c => G[c])] || G.neutral;
    // 名のある元の中間素材は分類の一番目、追加の品は名前で散らす
    const [k, base, step] = list[id.startsWith('x_') ? hashOf(id) % list.length : 0];
    r.grant = { k, v: base * (1 + step * r.tier) };
  }
}
