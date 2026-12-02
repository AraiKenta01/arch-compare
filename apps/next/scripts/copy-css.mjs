// 共通CSS(spec/assets/conduit.css)を無編集のまま public/ に複製する。
import { copyFile, mkdir } from "node:fs/promises";

const source = new URL("../../../spec/assets/conduit.css", import.meta.url);
const target = new URL("../public/conduit.css", import.meta.url);

await mkdir(new URL(".", target), { recursive: true });
await copyFile(source, target);
