// hidden_materials.js — 寄り道の地図の隠し採取ポイントでだけ採れる素材。
// side = 寄り道の番号(world.js の SIDE_DEF と同じ並び)、node = 採取点(bush 草むら / tree 木 / rock 岩 / water 水場)、
// weather = 要る天気(なしならいつでも)、chapter = 要る章(0始まり・なしならいつでも)、tool = 要る探索道具の id(なしなら不要)
// 寄り道の奥の地図(m1)の、決まった採取点でだけ出る。条件がそろった日にときどき採れる。
// 店には並ばず、宝箱からも出ず、調合の環の候補にも入らない。
export const HIDDEN = [
  { side: 0, node: 'bush', weather: 'stars', chapter: 1, tool: null, line: '星詠みの花 plant+medic b2w2 flower #d8c0ff' },
  { side: 7, node: 'tree', weather: 'fog', chapter: 6, tool: 'feather_key', line: '霧の繭 part+bug b4w3 bug #c8d8e8' },
  { side: 2, node: 'rock', weather: 'rain', chapter: 2, tool: null, line: '雨洗いの化石 stone+gem b2i1 rock #b0a890' },
  { side: 5, node: 'water', weather: null, chapter: 4, tool: 'boots_key', line: '秘湯の雫 water+medic i3w1 drop #f0e8d8' },
  // バッチ62: 残りの寄り道に隠し採取ポイントを4か所追加(採取点は4種しかないので重なるが、天気・章・道具の組み合わせは既存4か所・相互に重ならない)
  { side: 1, node: 'water', weather: 'sun', chapter: 1, tool: null, line: '潮だまりの銀魚 water+fish i2w1 fish #b8d8e8' },
  { side: 3, node: 'rock', weather: 'sun', chapter: 3, tool: 'bomb_key', line: '砂底の金塊 stone+ore f2b2 ore #e8c860' },
  { side: 4, node: 'tree', weather: 'stars', chapter: 4, tool: null, line: '月見の竹の子 wood+nut w3b1 berry #b8d890' },
  { side: 6, node: 'water', weather: 'fog', chapter: 6, tool: 'freeze_key', line: '樹根の氷柱 water+gem i4w1 crystal #b8e0f0' },
];
/** 隠し素材の id。寄り道ごとに1種 */
export const hiddenId = side => `h${side}_0`;
/** id から条件を引く */
export const HIDDEN_BY_ID = Object.fromEntries(HIDDEN.map(d => [hiddenId(d.side), d]));
