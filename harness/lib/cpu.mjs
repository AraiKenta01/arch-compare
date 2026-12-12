// プロセスグループの CPU 時間(秒)と RSS(MB)の合計。 使い方: node cpu.mjs <pgid>  → "cpu_seconds rss_mb"
import fs from 'fs';
const g = Number(process.argv[2]); const hz = 100; const page = 4096; let cpu = 0, rss = 0;
for (const d of fs.readdirSync('/proc').filter(x => /^\d+$/.test(x))) {
  try { const st = fs.readFileSync(`/proc/${d}/stat`, 'utf8'); const f = st.slice(st.lastIndexOf(')') + 2).split(' ');
    if (Number(f[2]) !== g) continue; cpu += (Number(f[11]) + Number(f[12])) / hz; rss += Number(f[21]) * page / 1048576; } catch {}
}
console.log(`${cpu.toFixed(3)} ${rss.toFixed(0)}`);
