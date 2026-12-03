import { cookies } from "next/headers";
import crypto from "node:crypto";
import { db } from "@/db";
import { admins, sessions } from "@/db/schema";
import { eq } from "drizzle-orm";

const SESSION_COOKIE = "sn_session";
const SESSION_DAYS = 7;

export function hashPassword(pw: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pw, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(pw: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const check = crypto.scryptSync(pw, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return (
    check.length === expected.length &&
    crypto.timingSafeEqual(check, expected)
  );
}

export async function createSessionToken(adminId: number): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.insert(sessions).values({ token, adminId, expiresAt });
  return token;
}

export async function destroySessionToken(token: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.token, token));
}

export async function setSessionCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
}

export interface SessionAdmin {
  id: number;
  name: string;
  email: string;
}

export async function getSessionAdmin(): Promise<SessionAdmin | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const rows = await db
    .select({
      id: admins.id,
      name: admins.name,
      email: admins.email,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .innerJoin(admins, eq(sessions.adminId, admins.id))
    .where(eq(sessions.token, token))
    .limit(1);

  const row = rows[0];
  if (!row) return null;
  if (row.expiresAt.getTime() < Date.now()) return null;
  return { id: row.id, name: row.name, email: row.email };
}

/* Rota admin: retorna 401 se não houver sessão válida */
export function jsonUnauthorized() {
  return Response.json({ error: "Não autenticado" }, { status: 401 });
}

