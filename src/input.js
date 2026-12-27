// input.js — キーボードとコントローラを同じ「操作」にまとめる。画面の項目は十字で選べる(マウスも使える)。
const KEYMAP = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down',
  Space: 'ok', Enter: 'ok', NumpadEnter: 'ok', KeyJ: 'ok', KeyZ: 'ok',
  KeyK: 'back', KeyX: 'back', Backspace: 'back',
  ShiftLeft: 'run', ShiftRight: 'run', KeyL: 'run', KeyC: 'run',
  KeyM: 'map', KeyN: 'note', KeyE: 'note', Tab: 'note', Escape: 'pause', KeyP: 'pause',
};
// 標準の並び: 0下 1右 2左 3上 4L 5R 6ZL 7ZR 8− 9＋ 12〜15十字
const NIN = /057e|nintendo|switch|joy-?con|(^|[^a-z])pro controller/i;
const PS = /054c|sony|playstation|dualshock|dualsense/i;
const LABEL = { nin: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '＋'], xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'VIEW', 'MENU'], ps: ['×', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'CREATE', 'OPTIONS'] };
let kind = 'xbox', usePad = false, padPrev = new Set();
const okIndex = () => (kind === 'nin' ? 1 : 0);
export const usingPad = () => usePad;
const PADNAME = { ok: () => okIndex(), back: () => 1 - okIndex(), note: () => 3, map: () => 8, pause: () => 9, run: () => 5 };
export const keyName = a => (usePad ? LABEL[kind][PADNAME[a]()] : { ok: 'Space', back: 'K', note: 'E', map: 'M', pause: 'Esc', run: 'Shift' }[a]);

const held = new Map(); // code -> action
let onPress = () => {};
export const onAction = fn => { onPress = fn; };
export const isDown = a => [...held.values()].includes(a) || padPrev.has(a);
export const axis = () => [(isDown('right') ? 1 : 0) - (isDown('left') ? 1 : 0), (isDown('down') ? 1 : 0) - (isDown('up') ? 1 : 0)];

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  // 文字を打っている間は、ゲームの操作にしない(Enter・Esc・上下で抜ける)
  if (e.target?.tagName === 'INPUT') {
    if (!e.isComposing && ['Enter', 'Escape', 'ArrowDown', 'ArrowUp'].includes(e.code)) { e.preventDefault(); e.target.blur(); }
    return;
  }
  const a = KEYMAP[e.code]; if (!a) return;
  e.preventDefault(); usePad = false; document.body.classList.add('keys');
  held.set(e.code, a);
  if (e.repeat && !['left', 'right', 'up', 'down'].includes(a)) return;
  onPress(a, e.repeat);
});
addEventListener('keyup', e => held.delete(e.code));
addEventListener('blur', () => { held.clear(); padPrev = new Set(); });
addEventListener('pointermove', () => document.body.classList.remove('keys'));

let repeatT = 0;
/** 1コマに1度。コントローラの押し始めを操作にして送る */
export function pollPad() {
  if (!navigator.getGamepads || (document.hasFocus && !document.hasFocus())) return;
  const now = new Set();
  for (const p of navigator.getGamepads()) {
    if (!p || p.buttons.length < 8) continue;
    const t = i => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.4)), ax = p.axes || [];
    if (t(14) || ax[0] < -0.45) now.add('left'); if (t(15) || ax[0] > 0.45) now.add('right');
    if (t(12) || ax[1] < -0.5) now.add('up'); if (t(13) || ax[1] > 0.5) now.add('down');
    if (p.buttons.some((b, i) => t(i))) { kind = NIN.test(p.id) ? 'nin' : PS.test(p.id) ? 'ps' : 'xbox'; usePad = true; document.body.classList.add('keys'); }
    const ok = okIndex();
    if (t(ok)) now.add('ok'); if (t(1 - ok)) now.add('back'); if (t(3)) now.add('note'); if (t(8)) now.add('map'); if (t(9)) now.add('pause');
    if (t(5) || t(7) || t(2)) now.add('run');
    if (t(4)) now.add('prev'); if (t(5)) now.add('next');
  }
  const dirs = ['left', 'right', 'up', 'down'];
  const dirHeld = dirs.some(d => now.has(d) && padPrev.has(d));
  repeatT = dirHeld ? repeatT + 1 : 0;
  const fresh = [...now].filter(a => !padPrev.has(a) || (dirs.includes(a) && repeatT > 24 && repeatT % 6 === 0));
  padPrev = now;
  for (const a of fresh) onPress(a, false);
}

// ---------- 画面の項目を十字で選ぶ ----------
const keyOf = el => `${el.dataset.act}|${el.dataset.arg ?? ''}`;
let focusKey = null;
const items = root => [...root.querySelectorAll('[data-act]')].filter(el => !el.disabled && !el.classList.contains('nofocus') && el.getBoundingClientRect().width > 0 && !el.matches('.dialog'));
export function current(root) { return root.querySelector('.focus'); }
function setFocus(root, el) {
  root.querySelector('.focus')?.classList.remove('focus');
  if (!el) { focusKey = null; return; }
  el.classList.add('focus'); if (el.dataset.act !== 'close') focusKey = keyOf(el);
  el.scrollIntoView?.({ block: 'nearest' });
}
/** 画面を描き直したあと、選んでいた項目を戻す。なければ主のボタン */
export function refocus(root) {
  if (root.querySelector('.focus')) return;
  const list = items(root);
  setFocus(root, list.find(el => keyOf(el) === focusKey) || list.find(el => el.classList.contains('main') && !el.closest('.tabs')) || list.find(el => el.dataset.act !== 'close' && el.dataset.act !== 'back') || list[0]);
}
export function moveFocus(root, dir) {
  const list = items(root), cur = current(root);
  if (!list.length) return;
  if (!cur || !list.includes(cur)) return setFocus(root, list[0]);
  const c = cur.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2;
  const [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir];
  let best = null, score = Infinity;
  for (const el of list) {
    if (el === cur) continue;
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2 - cx, y = r.top + r.height / 2 - cy;
    const along = x * dx + y * dy; if (along < 4) continue;
    // 進む向きの重なりがあれば近いものを、なければ斜めの遠さを足す
    const off = dx ? Math.max(0, r.top - c.bottom, c.top - r.bottom) : Math.max(0, r.left - c.right, c.left - r.right);
    const v = along + off * 3 + Math.abs(dx ? y : x) * 0.3;
    if (v < score) { score = v; best = el; }
  }
  if (best) setFocus(root, best);
}
export function press(root) { const el = current(root); if (!el) return false; el.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; }
/** 決まった項目へ合わせる(調合で環を選んだら候補へ、など) */
export function focusOn(root, selector) { const el = items(root).find(e => e.matches(selector)); if (el) setFocus(root, el); }
