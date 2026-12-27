// scene.js — 戦闘の背景の入口。草原は meadow.js、ほかの地方は scenery.js が描く。
import { drawMeadow } from './meadow.js';
import { drawScenery } from './scenery.js';

export function drawScene(g, theme, f, W, H) {
  if (theme === 'meadow') drawMeadow(g, f, W, H); else drawScenery(g, theme, f, W, H);
}
