// 結果のまとめを表示する。FAIL があれば終了コード 1。 使い方: node summary.mjs <outDir> <app>
import fs from 'fs';
import path from 'path';
const [dir, app] = process.argv.slice(2);
let fails = 0, passes = 0, skips = 0; const failed = [];
const all = [];
for (const f of ['static', 'visual', 'acceptance']) {
  const p = path.join(dir, `${f}.json`); if (!fs.existsSync(p)) continue;
  const j = JSON.parse(fs.readFileSync(p, 'utf8'));
  for (const c of j.checks) { all.push({ stage: f, ...c }); if (c.status === 'FAIL') { fails++; failed.push(c); } else if (c.status === 'PASS') passes++; else skips++; }
}
const v = all.filter(c => c.stage === 'visual');
if (v.length) { const bad = v.filter(c => c.status === 'FAIL'); const c4 = { stage: 'visual', id: 'C-04', desc: 'HTMLの構造とクラス名が公式テンプレートに合っている(見た目の差分で判定)', status: bad.length ? 'FAIL' : 'PASS', detail: bad.length ? `見た目の差分が基準を超えた画面: ${bad.map(c => c.id).join(', ')}` : '' }; all.push(c4); if (bad.length) { fails++; failed.push(c4); } else passes++; }
fs.writeFileSync(path.join(dir, 'result.json'), JSON.stringify({ app, date: new Date().toISOString(), pass: passes, fail: fails, skip: skips, checks: all }, null, 1));
console.log(`\n==== ${app}: PASS ${passes} / FAIL ${fails} / SKIP ${skips} ====`);
for (const c of failed) console.log(`  ✗ ${c.id}  ${c.desc}\n      ${c.detail}`);
process.exit(fails ? 1 : 0);
