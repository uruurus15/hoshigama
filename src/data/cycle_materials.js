// cycle_materials.js — 2周目以降にしか採れない素材。行 = '名 分類 属性 形 色'(属性は f火 i氷 b雷 w風 と数)
// node = 採れる採取点(bush 草むら / tree 木 / rock 岩 / water 水場)、weather = 要る天気(なしならいつでも)
// 地方ごとに1種。同じ道をもう一度歩くからこそ出会える、めぐりの素材。

export const CYCLE = [
  { tier: 0, node: 'bush', weather: null, line: 'めぐり草 plant w2i1 leaf #9fd8a0' },
  { tier: 1, node: 'water', weather: 'rain', line: 'めぐりの露 water i2w1 drop #b0e0ff' },
  { tier: 2, node: 'water', weather: null, line: 'めぐり貝 fish+stone i2b1 rock #e8d8f0' },
  { tier: 3, node: 'rock', weather: null, line: 'めぐり鉱 ore b3i1 ore #a8b8d8' },
  { tier: 4, node: 'rock', weather: 'fog', line: 'めぐり砂 stone+powder f2b2 rock #e8d8a0' },
  { tier: 5, node: 'rock', weather: 'stars', line: 'めぐり硝子 gem i2b2 crystal #d0e8ff' },
  { tier: 6, node: 'water', weather: null, line: 'めぐりの氷水 water+gem i4 drop #c8f0ff' },
  { tier: 7, node: 'rock', weather: null, line: 'めぐり火種 powder+ore f4b1 rock #ff9a60' },
  { tier: 8, node: 'rock', weather: null, line: 'めぐり星屑 gem+powder b4f2 crystal #ffe89a' },
];
/** 周回限定の素材の id。地方(章)ごとに1種 */
export const cycleId = tier => `y${tier}_0`;
