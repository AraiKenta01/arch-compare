// 使い方: node load.mjs <url> [総数] [同時接続数]  → サーバー単体の処理速度(ブラウザなし、Keep-Alive)
import http from 'http';
const [url, total = '2000', conc = '16'] = process.argv.slice(2);
const agent = new http.Agent({ keepAlive: true, maxSockets: +conc });
const one = () => new Promise((res, rej) => {
  const t = process.hrtime.bigint();
  http.get(url, { agent, headers: { 'accept-encoding': 'identity' } }, r => { let n = 0; r.on('data', d => (n += d.length)); r.on('end', () => res([Number(process.hrtime.bigint() - t) / 1e6, r.statusCode, n])); }).on('error', rej);
});
async function run(n) {
  const lat = []; let i = 0, bad = 0, bytes = 0;
  const t0 = Date.now();
  await Promise.all(Array.from({ length: +conc }, async () => { while (i++ < n) { const [ms, st, b] = await one(); lat.push(ms); bytes = b; if (st !== 200) bad++; } }));
  const sec = (Date.now() - t0) / 1000; lat.sort((a, b) => a - b);
  return { rps: Math.round(n / sec), p50: +lat[Math.floor(lat.length * 0.5)].toFixed(1), p99: +lat[Math.floor(lat.length * 0.99)].toFixed(1), bad, bytes };
}
await run(300);
console.log(JSON.stringify(await run(+total)));
