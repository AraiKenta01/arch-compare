import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL ?? "postgres://conduit:conduit@localhost:5432/conduit";

// 開発時のホットリロードで接続プールが増えないようにする
const globalForDb = globalThis as unknown as { pool?: Pool };
const pool = (globalForDb.pool ??= new Pool({ connectionString }));

export const db = drizzle({ client: pool });
