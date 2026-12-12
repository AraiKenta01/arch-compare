// 試験の共通部品: 引数、結果の記録、ブラウザの共通設定
import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';

export function parseArgs(argv = process.argv.slice(2)) {
  const a = {};
  for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) a[argv[i].slice(2)] = argv[i + 1]?.startsWith('--') || argv[i + 1] === undefined ? true : argv[++i];
  const cfg = JSON.parse(fs.readFileSync(a['apps-json'], 'utf8'));
  a.cfg = cfg[a.app];
  return a;
}

export class Results {
  constructor(stage, out) { this.stage = stage; this.out = out; this.checks = []; }
  add(id, desc, status, detail = '') { this.checks.push({ id, desc, status, detail: String(detail).slice(0, 400) }); const mark = { PASS: '✓', FAIL: '✗', SKIP: '-' }[status]; console.log(`  ${mark} ${id.padEnd(5)} ${desc}${status === 'PASS' ? '' : '  ' + String(detail).slice(0, 200)}`); }
  // fn: true を返せば PASS。文字列を返す/例外を投げれば FAIL(その文字列が理由)
  async check(id, desc, fn) {
    try { const r = await fn(); if (r === true || r === undefined) this.add(id, desc, 'PASS'); else if (r === 'SKIP') this.add(id, desc, 'SKIP', '対象外'); else this.add(id, desc, 'FAIL', r === false ? '条件を満たしていません' : r); }
    catch (e) { this.add(id, desc, 'FAIL', e.message.split('\n')[0]); }
  }
  save() { fs.mkdirSync(this.out, { recursive: true }); fs.writeFileSync(path.join(this.out, `${this.stage}.json`), JSON.stringify({ stage: this.stage, checks: this.checks }, null, 1)); return this.checks.some(c => c.status === 'FAIL'); }
}

// Google Fonts だけ通し、他の外部通信は遮断する(再現性のため)
export const allowHosts = ['localhost', 'fonts.googleapis.com', 'fonts.gstatic.com'];
export async function newPage(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-US', timezoneId: 'Asia/Tokyo', ...opts });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  page.errors = []; page.dialogs = 0;
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('dialog', d => { page.dialogs++; d.dismiss(); });
  await page.route(u => { const x = new URL(u.toString()); return x.protocol !== 'data:' && !allowHosts.includes(x.hostname); }, r => r.abort());
  return page;
}
export async function launch() { return chromium.launch(); }
export const settle = async p => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(700); };
