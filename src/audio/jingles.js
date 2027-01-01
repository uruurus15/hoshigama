// jingles.js — 合図の短い曲(一度だけ鳴らす)。大釜の主題(付点で伸びて回り、順に上がって戻る)を使う
const P = (i, src, o = {}) => ({ i, src, ...o });
const parts = {
  lead: P('ocarina', 'mel', { g: 0.5 }), brass: P('horn', 'mel', { g: 0.34, oct: -1, pan: 0.2 }), shine: P('glock', 'mel', { g: 0.18, oct: 1, pan: -0.25, rev: 0.4 }),
  harp: P('harp', 'comp', { g: 0.3, pan: -0.3, lo: 55, strum: 0.07, rhythm: [[0, 3.5, 0.85]] }),
  pad: P('strings', 'pad', { g: 0.1, around: 58 }), bass: P('pizz', 'bass', { g: 0.5, line: [[0, 2, 'r', 1]] }),
  choir: P('choir', 'pad', { g: 0.1, around: 64, rev: 0.45 }), timp: P('timp', 'perc', { g: 0.35, pat: 'x...' }), crash: P('crash', 'perc', { g: 0.3, pat: 'x...' }),
};
const J = (bpm, chords, mel, use) => ({ bpm, meter: 4, form: 'A', parts, once: true, sections: { A: { chords, mel, parts: use } } });
export const JINGLES = {
  victory: J(140, 'D | G,A | D', '(e5)f#5:.75! g5:.25 f#5 d5 e5:1 a5:1 | b5:1 g5 b5 a5:1 c#6:1 | d6:3! r:1', 'lead brass harp bass pad'),
  bossdown: J(112, 'D | A7,D | D/F#,A | D', 'f#5:1.5! g5 f#5 d5 e5:1 | a4:1 b4 c#5 d5:2 | f#5:1.5 g5 f#5 d5 a5:1 | (c#6)d6:3! r:1', 'lead brass shine harp bass pad choir timp crash'),
  defeat: J(72, 'Dm | A7,Dm | Dm', 'f5:1.5 g5 f5 d5 e5:1 | a4:1 bb4 c#5 d5:2 | d5:3? r:1', 'lead:clarinet harp bass pad'),
  great: J(132, 'D | A7,D', 'f#5:.75 g5:.25 f#5 d5 a5:1 b5 c#6 | (c#6)d6:3! r:1', 'lead shine harp bass pad'),
  chapter: J(96, 'D | Bm,Em | A7 | G,A7 | D', 'f#5:3 g5:1 | f#5:2 d5:1 e5:1 | a4:2 b4:1 c#5:1 | d5:1 g5:1 a5 b5 c#6:1 | d6:3! r:1', 'lead brass shine harp bass pad choir'),
};
