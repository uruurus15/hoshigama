// worker.js — 録り音と効果音を裏で作る
import { makeZone } from './inst.js';
import { render } from './sfx.js';
self.onmessage = e => { const { id, kind, a, b } = e.data; let d = null; try { d = kind === 'zone' ? makeZone(a, b) : render(a, b); } catch { /* その音は鳴らさない */ } self.postMessage({ id, d }, d ? [d.buffer] : []); };
