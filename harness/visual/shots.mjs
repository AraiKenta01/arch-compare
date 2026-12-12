// 見た目の比較用に、同じ画面のスクリーンショットを撮る。 使い方: node visual/shots.mjs --app <n> --base <URL> --shots <dir> --apps-json <f> --out <dir>
import fs from 'fs';
import { parseArgs, newPage, launch, settle } from '../lib/pw.mjs';
const args = parseArgs();
const { base, shots } = args;
fs.mkdirSync(shots, { recursive: true });
const browser = await launch();
const p = await newPage(browser);
const shot = async (label, url) => {
  if (url) { await p.goto(base + url, { waitUntil: 'load' }); await settle(p); }
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(900); await p.mouse.move(0, 0);
  await p.screenshot({ path: `${shots}/${label}.png`, fullPage: true });
};
// 書き込みをしない画面だけを撮る(受け入れ試験の前に実行する)
await shot('01-home', '/');
await shot('02-home-page2', '/?page=2');
await shot('03-home-tag-react', '/?tag=react');
await shot('04-home-empty', '/?tag=nothing');
await shot('05-detail', '/article/sample-article-30');
await shot('06-login', '/login');
await p.getByPlaceholder('Email').fill('nobody@example.com'); await p.getByPlaceholder('Password').fill('x');
await p.getByRole('button', { name: 'Sign in' }).click(); await settle(p); await shot('07-login-error');
await shot('08-notfound', '/article/does-not-exist');
await p.goto(base + '/login', { waitUntil: 'load' });
await p.getByPlaceholder('Email').fill('carol@example.com'); await p.getByPlaceholder('Password').fill('x');
await p.getByRole('button', { name: 'Sign in' }).click(); await settle(p);
await shot('09-home-loggedin', '/');
await shot('10-detail-own', '/article/sample-article-30');
await shot('11-detail-other', '/article/sample-article-29');
await shot('12-editor-new', '/editor');
await p.getByPlaceholder('Article Title').fill('xxxxx'); await p.getByRole('button', { name: 'Publish Article' }).click(); await settle(p); await shot('13-editor-error');
await shot('14-editor-edit', '/editor/sample-article-30');
await browser.close();
console.log(`スクリーンショットを ${shots} に保存しました`);
