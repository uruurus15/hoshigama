// scene.js — いまの場面 → 鳴らす曲と厚み。音は出さない(試験できる純関数)
export const THEME_SONG = { meadow: 'meadow', hill: 'hill', forest: 'forest', lake: 'lake', mine: 'mine', desert: 'desert', glass: 'glass', snow: 'snow', volcano: 'volcano', tower: 'tower' };
export function songFor({ kind, areaId = '', theme = 'meadow', boss = false, final = false, half = false }) {
  if (kind === 'title') return { id: 'title', lv: 9, tempo: 1 };
  if (kind === 'ending') return { id: 'ending', lv: 9, tempo: 1 };
  // 主は体力が半分を切ると厚く、速くなる
  if (kind === 'battle') return boss ? { id: final ? 'final' : 'boss', lv: half ? 9 : 5, tempo: half ? 1.07 : 1 } : { id: 'battle', lv: 5, tempo: 1 };
  if (areaId === 'atelier') return { id: 'atelier', lv: 9, tempo: 1 };
  const m = /m(\d)$/.exec(areaId);
  return { id: THEME_SONG[theme] || 'meadow', lv: m ? +m[1] : 0, tempo: 1 };
}
/** 足音の種類 */
export function stepFor({ theme, look, tile }) {
  if (tile === '~' || tile === 'w') return 'water';
  if (tile === '=' || tile === 'B') return 'wood';
  if (look === 'wreck') return 'wood';
  if (theme === 'snow') return 'snow';
  if (theme === 'desert') return 'sand';
  if (['mine', 'glass', 'volcano', 'tower'].includes(theme)) return 'stone';
  return 'grass';
}
