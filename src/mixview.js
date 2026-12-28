// mixview.js — 調合の環(魔法陣に浮かぶ宝石)と品質の目盛りの絵
import { ELEMS } from './data.js';

const R = 52, DX = R * 1.93, DY = R * 1.68;
const TIER_MARK = ['', 'I', 'II', 'III', 'IV'];
// 宝石の面の色: [光、地、影]
const GEM = { fire: ['#ffb08a', '#d8503a', '#7a1c24'], ice: ['#a8ecff', '#2f8ac8', '#16386e'], bolt: ['#fff0a0', '#c89420', '#6a4008'], wind: ['#b8f8c0', '#2f9a62', '#104a3a'] };
const EMBLEM = {
  fire: 'M0-7C4-2 6 0 5 3.5C4 6 2 7 0 7C-3 7-5.5 5-5 2C-4.6 0-3-1-2.4-3C-1.4-1.6-1-1 0-.6C.8-2.6.8-4.6 0-7Z',
  ice: 'M0-7.5L2 -2 7.5 0 2 2 0 7.5-2 2-7.5 0-2-2Z',
  bolt: 'M2-8L-5 1H-.5L-2.5 8 5-1.5H.5Z',
  wind: 'M-7-2H2.5C5.5-2 5.5-6 2.5-6C1-6 .4-5 .4-4M-7 1.5H5C8 1.5 8 6 5 6C3.6 6 3 5 3 4M-6 5H-1',
};

const pts = (x, y, r) => Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 3 * i + Math.PI / 6; return `${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`; }).join(' ');
const emblem = (elem, x, y, on) => `<circle cx="${x}" cy="${y}" r="11" fill="${on ? GEM[elem][2] : '#2a2440'}" stroke="url(#gold)" stroke-width="2.4"/><path transform="translate(${x} ${y}) scale(.95)" d="${EMBLEM[elem]}" ${elem === 'wind' ? `fill="none" stroke="${on ? '#d8ffe0' : '#8a86a8'}" stroke-width="1.8" stroke-linecap="round"` : `fill="${on ? GEM[elem][0] : '#8a86a8'}"`}/>`;

/** info: { need(i), text(i), icons(i) → 投入した素材の絵の URL } */
export function ringSVG(rec, ev, sel, info) {
  const at = rec.rings.map(r => [r.x * DX + r.y * DX / 2, r.y * DY]);
  const xs = at.map(p => p[0]), ys = at.map(p => p[1]);
  const minX = Math.min(...xs) - R - 8, maxX = Math.max(...xs) + R + 8, minY = Math.min(...ys) - R - 12, maxY = Math.max(...ys) + R + 14;
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, big = Math.max(maxX - minX, maxY - minY) / 2 - 4;
  let out = `<svg class="circle" viewBox="${minX} ${minY} ${maxX - minX} ${maxY - minY}" style="width:100%;height:100%;overflow:visible"><defs>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2b8"/><stop offset=".5" stop-color="#d89a38"/><stop offset="1" stop-color="#8a5418"/></linearGradient>
    ${Object.entries(GEM).map(([k, [a, b, c]]) => `<radialGradient id="gem-${k}" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`).join('')}
    <radialGradient id="gem-off" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#6a6488"/><stop offset=".55" stop-color="#37325a"/><stop offset="1" stop-color="#181432"/></radialGradient>
    <radialGradient id="halo"><stop offset="0" stop-color="#142a40" stop-opacity=".88"/><stop offset=".72" stop-color="#1a1840" stop-opacity=".7"/><stop offset="1" stop-color="#1a1840" stop-opacity="0"/></radialGradient></defs>`;
  // 魔法陣
  out += `<g style="pointer-events:none" fill="none" stroke="#8ff0dc"><circle cx="${cx}" cy="${cy}" r="${big + 22}" fill="url(#halo)" stroke="none"/>
    <circle cx="${cx}" cy="${cy}" r="${big}" stroke-opacity=".5" stroke-width="1.5"/><circle cx="${cx}" cy="${cy}" r="${big - 7}" stroke-opacity=".3" stroke-width="5" stroke-dasharray="2 9"/><circle cx="${cx}" cy="${cy}" r="${big - 15}" stroke-opacity=".35" stroke-width="1"/>
    <polygon points="${pts(cx, cy, big - 15)}" stroke-opacity=".18"/><polygon points="${[0, 1, 2].map(i => `${cx + Math.cos(i * 2.094 - 1.571) * (big - 15)},${cy + Math.sin(i * 2.094 - 1.571) * (big - 15)}`).join(' ')}" stroke-opacity=".2"/></g>`;
  // 環のつながり(光る筋)
  rec.rings.forEach((r, i) => {
    if (!r.link) return;
    const [ax, ay] = at[r.link[0]], [bx, by] = at[i], on = ev.unlocked[i];
    out += `<g style="pointer-events:none"><line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="${on ? '#ffd878' : '#8a84b0'}" stroke-opacity="${on ? .55 : .4}" stroke-width="12"/><line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="${on ? '#fff6c8' : '#b8b2d8'}" stroke-width="3" ${on ? '' : 'stroke-dasharray="4 4"'}/></g>`;
  });
  rec.rings.forEach((r, i) => {
    const [x, y] = at[i], e = ELEMS.find(k => k.id === r.elem), open = ev.unlocked[i], t = ev.tiers[i], max = r.th[r.th.length - 1], next = r.th[t] ?? max, txt = info.text(r, t || 1);
    const fit = (s, len) => (s.length > len ? ` textLength="${R * 1.56}" lengthAdjust="spacingAndGlyphs"` : '');
    const need = `${r.ess ? '★' : ''}${info.need(r.need)}`;
    out += `<g class="ring${sel === i ? ' sel' : ''}" data-act="ring" data-arg="${i}">
      ${sel === i ? `<polygon points="${pts(x, y, R + 5)}" fill="none" stroke="#ffe27a" stroke-width="4" class="glowline"/>` : ''}
      <polygon class="bg" points="${pts(x, y, R)}" fill="${r.ess ? 'url(#gold)' : '#b8b0d8'}" stroke="#170a2e" stroke-width="2.5"/>
      <polygon class="face" points="${pts(x, y, R - (r.ess ? 5 : 3))}" fill="url(#gem-${open ? r.elem : 'off'})" stroke="#170a2e" stroke-width="1.5"/>
      <polygon points="${x - R * .74},${y - R * .42} ${x},${y - R * .85} ${x + R * .74},${y - R * .42} ${x + R * .5},${y - R * .28} ${x},${y - R * .56} ${x - R * .5},${y - R * .28}" fill="#fff" fill-opacity="${open ? .28 : .1}" style="pointer-events:none"/>
      <text x="${x}" y="${y - 25}" text-anchor="middle"${fit(need, 7)}>${need}</text>
      <text class="big" x="${x}" y="${y - 7}" text-anchor="middle">${open ? `${e.name} ${ev.points[i]}/${next}` : '未開放'}</text>`;
    if (open) {
      const w = 62, full = Math.max(max, 1);
      out += `<rect x="${x - w / 2}" y="${y - 2}" width="${w}" height="6" rx="3" fill="#170a2e" fill-opacity=".75"/><rect x="${x - w / 2 + 1}" y="${y - 1}" width="${Math.max(0, Math.min(1, ev.points[i] / full) * (w - 2))}" height="4" rx="2" fill="${ev.points[i] ? '#fff6b0' : 'none'}"/>
        ${r.th.slice(0, -1).map(v => `<rect x="${x - w / 2 + v / full * w - 1}" y="${y - 3}" width="2" height="8" fill="#f8d080"/>`).join('')}`;
    } else out += `<g transform="translate(${x} ${y + 1}) scale(.8)" style="pointer-events:none"><rect x="-6" y="-2" width="12" height="9" rx="2" fill="#d8b860"/><path d="M-3.5-2v-3a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="#d8b860" stroke-width="2"/></g>`;
    out += `<text x="${x}" y="${y + 20}" text-anchor="middle"${fit(txt, 8)}>${txt}</text>
      <text class="tier" x="${x}" y="${y + 32}" text-anchor="middle">${t ? TIER_MARK[t] + ' 発動' : ev.filled[i] ? `${ev.filled[i]}個` : ''}</text>
      ${emblem(r.elem, x, y - R + 3, open)}`;
    // 投入した素材の絵
    const icons = info.icons(i), shown = icons.slice(0, 3), n = shown.length + (icons.length > 3 ? 1 : 0);
    shown.forEach((src, k) => { const ix = x + (k - (n - 1) / 2) * 13; out += `<circle cx="${ix}" cy="${y + R - 9}" r="6.5" fill="#fff6dc" stroke="url(#gold)" stroke-width="1.5"/><image href="${src}" x="${ix - 6}" y="${y + R - 15}" width="12" height="12"/>`; });
    if (icons.length > 3) { const ix = x + (3 - (n - 1) / 2) * 13; out += `<circle cx="${ix}" cy="${y + R - 9}" r="6.5" fill="#4a2a78" stroke="url(#gold)" stroke-width="1.5"/><text class="more" x="${ix}" y="${y + R - 6}" text-anchor="middle">+${icons.length - 3}</text>`; }
    out += '</g>';
  });
  // 開放の条件は、二つの環の間に置く
  rec.rings.forEach((r, i) => {
    if (!r.link) return;
    const [ax, ay] = at[r.link[0]], [bx, by] = at[i], mx = (ax + bx) / 2, my = (ay + by) / 2, ok = ev.unlocked[i];
    out += `<g class="link" style="pointer-events:none"><path d="M${mx} ${my - 10}L${mx + 10} ${my}L${mx} ${my + 10}L${mx - 10} ${my}Z" fill="${ok ? '#ffd35c' : '#2a1c52'}" stroke="${ok ? '#7a4a10' : '#d8b860'}" stroke-width="2"/><text class="${ok ? 'ink' : ''}" x="${mx}" y="${my + 4}" text-anchor="middle">${ok ? '✓' : r.link[1]}</text></g>`;
  });
  return out + '</svg>';
}

/** 品質の内訳を一本の目盛りにする(平均・最高の上乗せ・環・特性) */
export function gauge(ev) {
  const cap = Math.max(1, ev.cap), part = v => Math.max(0, Math.min(100, v / cap * 100));
  const a = part(ev.avg), bb = Math.min(100 - a, part(ev.bestBonus || 0)), b = Math.min(100 - a - bb, part(ev.ringQual)), c = Math.min(100 - a - bb - b, part(ev.traitQual));
  return `<div class="gauge"><i class="avg" style="width:${a}%"></i><i class="best" style="width:${bb}%"></i><i class="rq" style="width:${b}%"></i><i class="tq" style="width:${c}%"></i></div>`;
}
