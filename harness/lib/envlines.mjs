// apps.json の env 欄を、シェルで eval できる export 行にする。 使い方: node envlines.mjs <apps.json> <target> <dbPort>
import fs from 'fs';
const [file, target, dbPort] = process.argv.slice(2);
const env = JSON.parse(fs.readFileSync(file, 'utf8'))[target]?.env ?? {};
for (const [k, v] of Object.entries(env)) console.log(`export ${k}='${String(v).replaceAll('{dbPort}', dbPort).replaceAll("'", "'\\''")}'`);
