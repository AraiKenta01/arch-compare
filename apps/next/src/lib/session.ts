import "server-only";
import { randomBytes } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";

const COOKIE = "session";
const MAX_AGE = 60 * 60 * 24 * 7;

// 秘密情報はコミットしない。未指定ならプロセスごとに鍵を作る(再起動するとログアウトする)。
const globalForSession = globalThis as unknown as { sessionKey?: Uint8Array };
const key = (globalForSession.sessionKey ??= process.env.SESSION_SECRET
  ? new TextEncoder().encode(process.env.SESSION_SECRET)
  : randomBytes(32));

export async function createSession(userId: number) {
  const token = await new SignJWT()
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: MAX_AGE });
}

export async function deleteSession() {
  (await cookies()).delete(COOKIE);
}

export async function readSessionUserId(): Promise<number | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    return Number(payload.sub);
  } catch {
    return null;
  }
}
