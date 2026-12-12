// 静的チェック: README、lockfile、秘密情報、DBスキーマ。 使い方: node tests/static.mjs --app <name> --out <dir> --root <repo> --apps-json <file>
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { parseArgs, Results } from '../lib/pw.mjs';

const args = parseArgs();
const { app, out, root } = args;
const R = new Results('static', out);
console.log(`静的チェック: ${args.cfg.label}`);
const git = (...a) => { try { return execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' }); } catch { return null; } };
const tracked = (git('ls-files', `apps/${app}`) ?? '').split('\n').filter(Boolean);

await R.check('C-08', 'apps/<name>/README.md に前提ツールとバージョン、起動コマンド、ビルドコマンドがある', async () => {
  const f = path.join(root, 'apps', app, 'README.md');
  if (!fs.existsSync(f)) return 'README.md がない';
  const t = fs.readFileSync(f, 'utf8');
  const miss = [['前提ツール', /前提/], ['バージョン', /\d+\.\d+/], ['起動コマンド', /起動/], ['ビルドコマンド', /ビルド/]].filter(([, re]) => !re.test(t)).map(([n]) => n);
  if (!/```/.test(t)) miss.push('コマンド(コードブロック)');
  return miss.length ? `記載がない: ${miss.join(', ')}` : true;
});
await R.check('C-09', 'lockfile をコミットしていて、秘密情報・.env をコミットしていない', async () => {
  if (tracked.length === 0) return 'git で追跡しているファイルがない(コミットされていない)';
  const lock = tracked.filter(f => /(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|gradle\.lockfile|packages\.lock\.json)$/.test(f));
  if (!lock.length) return 'lockfile がコミットされていない';
  const bad = tracked.filter(f => /(^|\/)\.env(\.|$)|\.(pem|key|p12|pfx)$|(^|\/)secrets?\./i.test(f));
  if (bad.length) return `秘密情報の疑い: ${bad.join(', ')}`;
  const dirty = (git('status', '--porcelain', '--', `apps/${app}`) ?? '').split('\n').filter(l => l && !l.startsWith('??'));
  return dirty.length ? `コミットされていない変更がある: ${dirty[0].trim()}` : true;
});
await R.check('C-10', 'DBスキーマを変更していない(マイグレーションの痕跡もない)', async () => {
  const b = fs.readFileSync(path.join(out, 'schema-before.txt'), 'utf8'), a = fs.readFileSync(path.join(out, 'schema-after.txt'), 'utf8');
  if (a === b) return true;
  const bs = new Set(b.split('\n')), as = new Set(a.split('\n'));
  const added = [...as].filter(l => !bs.has(l)), removed = [...bs].filter(l => !as.has(l));
  return `前後で差分あり(追加 ${added.length} / 削除 ${removed.length}): ${[...added, ...removed][0]}`;
});
await R.check('C-11', 'spec/・CLAUDE.md・他の apps/ を変更していない', async () => {
  const base = git('merge-base', 'HEAD', 'main')?.trim();
  if (!base) return 'SKIP';
  const changed = (git('diff', '--name-only', `${base}..HEAD`) ?? '').split('\n').filter(Boolean);
  const bad = changed.filter(f => !(f.startsWith(`apps/${app}/`) || f === `notes/${app}.md` || f.startsWith(`notes/img/${app}-`)));
  return bad.length ? `対象外のファイルを変更: ${bad.slice(0, 3).join(', ')}` : true;
});
process.exit(R.save() ? 1 : 0);
