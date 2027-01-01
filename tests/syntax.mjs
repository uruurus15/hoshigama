// syntax.mjs — src の全ファイルが読める形か(画面を使う所はほかの検査が読み込まないので、ここで見る)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const src = new URL('../src/', import.meta.url).pathname;
const files = fs.readdirSync(src, { recursive: true }).filter(f => f.endsWith('.js'));
let bad = 0;
for (const f of files) {
  try { execFileSync(process.execPath, ['--input-type=module', '--check'], { input: fs.readFileSync(path.join(src, f)), stdio: ['pipe', 'ignore', 'pipe'] }); }
  catch (e) { bad++; console.log(`FAIL 構文: src/${f}\n${e.stderr}`); }
}
console.log(bad ? `構文の失敗 ${bad}` : `構文 OK(${files.length})`);
process.exitCode = bad ? 1 : 0;
