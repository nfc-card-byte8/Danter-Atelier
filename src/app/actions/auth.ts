"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import {
  consumeResetToken,
  createResetToken,
  createSession,
  destroySession,
  safePath,
} from "@/lib/auth";
import { isUniqueViolation } from "@/lib/db-errors";
import { emailEnabled, sendEmails } from "@/lib/email";
import { field, parseForm, type FormState } from "@/lib/forms";
import { hashPassword, verifyPassword } from "@/lib/password";
import { allow, clientIp } from "@/lib/rate-limit";
import { siteUrl } from "@/lib/site-url";

const TOO_MANY = "Demasiados intentos. Espera 15 minutos y vuelve a probar.";

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const { data, error } = parseForm(
    z.object({ email: field.email, password: z.string().min(1, "Escribe tu contraseña.").max(200) }),
    form,
  );
  if (error !== null) return { error };
  if (!(await allow(`entrar:${await clientIp()}`, 30, 15)) || !(await allow(`entrar:${data.email}`, 10, 15)))
    return { error: TOO_MANY };

  const [user] = await getDb().select().from(users).where(eq(users.email, data.email));
  // Se calcula también cuando la cuenta no existe, para que ambos casos tarden lo mismo.
  const valid = user
    ? await verifyPassword(data.password, user.passwordHash)
    : (await hashPassword(data.password), false);
  if (!valid) return { error: "El correo o la contraseña no coinciden." };

  await createSession(user.id);
  const home = user.role === "admin" ? "/admin" : user.role === "support" ? "/soporte" : "/cuenta";
  redirect(safePath(form.get("volver"), home));
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const { data, error } = parseForm(
    z.object({ name: field.text("Nombre", 120), email: field.email, password: field.password }),
    form,
  );
  if (error !== null) return { error };
  if (!(await allow(`registro:${await clientIp()}`, 10, 60))) return { error: TOO_MANY };
  let userId: string;
  try {
    const [user] = await getDb()
      .insert(users)
      .values({ name: data.name, email: data.email, passwordHash: await hashPassword(data.password) })
      .returning();
    userId = user.id;
  } catch (e) {
    if (isUniqueViolation(e)) return { error: "Ya hay una cuenta con ese correo. Entra con ella." };
    throw e;
  }
  await createSession(userId);
  redirect(safePath(form.get("volver")));
}

export async function signOut() {
  await destroySession();
  redirect("/");
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const { data, error } = parseForm(z.object({ email: field.email }), form);
  if (error !== null) return { error };
  if (!emailEnabled())
    return { error: "Ahora no podemos enviar correos. Pide a soporte un enlace para cambiarla." };
  if (!(await allow(`recuperar:${await clientIp()}`, 5, 15))) return { error: TOO_MANY };
  const [user] = await getDb().select().from(users).where(eq(users.email, data.email));
  if (user) {
    const token = await createResetToken(user.id);
    await sendEmails([
      {
        to: user.email,
        subject: "Cambia tu contraseña de Danter Atelier",
        text: `Abre este enlace para elegir una contraseña nueva. Caduca en 2 horas.\n\n${siteUrl()}/restablecer/${token}\n\nSi no lo has pedido tú, ignora este correo.`,
      },
    ]);
  }
  return { ok: "Si hay una cuenta con ese correo, te llegará un enlace en unos minutos." };
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const { data, error } = parseForm(
    z.object({ token: z.string().min(20, "El enlace no es válido.").max(100), password: field.password }),
    form,
  );
  if (error !== null) return { error };
  const userId = await consumeResetToken(data.token, await hashPassword(data.password));
  if (!userId) return { error: "El enlace ha caducado o ya se usó. Pide uno nuevo." };
  await createSession(userId);
  redirect("/cuenta");
}
