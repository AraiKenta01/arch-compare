"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { sanitizeText } from "@/lib/params";
import { createSession, deleteSession } from "@/lib/session";

export type LoginState = { email: string; errors: string[] };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = sanitizeText(String(formData.get("email") ?? "").trim());
  // パスワードは検証しない(spec)
  const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (!user) return { email, errors: ["email or password is invalid"] };

  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await deleteSession();
  redirect("/");
}
