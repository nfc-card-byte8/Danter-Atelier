import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db";
import { passwordResets, sessions, users, type Role } from "@/db/schema";

const COOKIE = "sesion";
const SESSION_DAYS = 30;

export type User = typeof users.$inferSelect;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  const db = getDb();
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({ tokenHash: hash(token), userId, expiresAt });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await getDb().delete(sessions).where(eq(sessions.tokenHash, hash(token)));
  jar.delete(COOKIE);
}

export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [row] = await getDb()
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, hash(token)), gt(sessions.expiresAt, new Date())));
  return row?.user ?? null;
});

export async function requireUser(returnTo = "/cuenta"): Promise<User> {
  const user = await getUser();
  if (!user) redirect(`/entrar?volver=${encodeURIComponent(returnTo)}`);
  return user;
}

/** Exige uno de los roles. Se llama en cada página y en cada acción de los paneles. */
export async function requireRole(...roles: Role[]): Promise<User> {
  const user = await requireUser(roles.includes("support") ? "/soporte" : "/admin");
  if (!roles.includes(user.role)) notFound();
  return user;
}

export const requireAdmin = () => requireRole("admin");
export const requireStaff = () => requireRole("admin", "support");

export const isMember = (user: User | null) =>
  user?.subscriptionStatus === "active" || user?.subscriptionStatus === "trialing";

export async function createResetToken(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const db = getDb();
  await db.delete(passwordResets).where(eq(passwordResets.userId, userId));
  await db.insert(passwordResets).values({
    tokenHash: hash(token),
    userId,
    expiresAt: new Date(Date.now() + 2 * 3_600_000),
  });
  return token;
}

/** Gasta el enlace de un solo uso y cierra todas las sesiones de esa cuenta. */
export async function consumeResetToken(token: string, passwordHash: string) {
  return getDb().transaction(async (tx) => {
    const [reset] = await tx
      .delete(passwordResets)
      .where(and(eq(passwordResets.tokenHash, hash(token)), gt(passwordResets.expiresAt, new Date())))
      .returning();
    if (!reset) return null;
    await tx.update(users).set({ passwordHash }).where(eq(users.id, reset.userId));
    await tx.delete(sessions).where(eq(sessions.userId, reset.userId));
    return reset.userId;
  });
}

/** Solo rutas internas, para no redirigir a otra web tras iniciar sesión. */
export const safePath = (path: unknown, fallback = "/cuenta") =>
  typeof path === "string" && /^\/(?![/\\])[^\\\s]*$/.test(path) ? path : fallback;
