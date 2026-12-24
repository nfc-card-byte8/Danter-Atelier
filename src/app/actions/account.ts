"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { appointments, proposals, sessions, ticketMessages, tickets, users } from "@/db/schema";
import { createSession, requireUser } from "@/lib/auth";
import { freeSlots } from "@/lib/booking";
import { isUniqueViolation } from "@/lib/db-errors";
import { sendEmails } from "@/lib/email";
import { formatDay } from "@/lib/format";
import { field, parseForm, type FormState } from "@/lib/forms";
import { hashPassword, verifyPassword } from "@/lib/password";
import { allow, clientIp } from "@/lib/rate-limit";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/site-url";

async function notifyAdmin(subject: string, text: string) {
  const { contactEmail } = await getSettings();
  if (contactEmail) await sendEmails([{ to: contactEmail, subject, text }]);
}

export async function bookAppointment(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/a-medida");
  const { data, error } = parseForm(
    z.object({
      day: field.day,
      time: field.time,
      phone: field.phone,
      notes: field.optional("Qué tienes en mente", 2000),
      productId: z.union([field.id, z.literal("")]).optional(),
    }),
    form,
  );
  if (error !== null) return { error };
  const db = getDb();
  const [{ active }] = await db
    .select({ active: sql<number>`count(*)::int` })
    .from(appointments)
    .where(and(eq(appointments.userId, user.id), inArray(appointments.status, ["pending", "confirmed"]),
      sql`${appointments.day} >= (now() at time zone 'Europe/Madrid')::date`));
  if (active >= 3) return { error: "Ya tienes 3 citas pendientes. Cancela alguna para pedir otra." };

  const taken = "Esa hora acaba de ocuparse. Elige otra.";
  const slots = await freeSlots(data.day, data.day);
  if (!slots[data.day]?.includes(data.time)) return { error: taken };
  try {
    await db.insert(appointments).values({
      userId: user.id,
      day: data.day,
      time: data.time,
      phone: data.phone,
      notes: data.notes,
      productId: data.productId || null,
    });
  } catch (e) {
    if (isUniqueViolation(e)) return { error: taken };
    throw e;
  }
  if (!user.phone) await db.update(users).set({ phone: data.phone }).where(eq(users.id, user.id));
  await notifyAdmin(
    `Nueva cita: ${formatDay(data.day)}, ${data.time}`,
    `${user.name} pide cita el ${formatDay(data.day)} a las ${data.time}.\n\nConfírmala aquí: ${siteUrl()}/admin/citas`,
  );
  redirect("/cuenta/citas?nueva=1");
}

export async function cancelMyAppointment(form: FormData) {
  const user = await requireUser("/cuenta/citas");
  const { data } = parseForm(z.object({ id: field.id }), form);
  if (!data) return;
  const [cancelled] = await getDb()
    .update(appointments)
    .set({ status: "cancelled" })
    .where(
      and(
        eq(appointments.id, data.id),
        eq(appointments.userId, user.id),
        inArray(appointments.status, ["pending", "confirmed"]),
      ),
    )
    .returning();
  if (cancelled)
    await notifyAdmin(
      `Cita cancelada: ${formatDay(cancelled.day)}, ${cancelled.time}`,
      `${user.name} ha cancelado su cita.`,
    );
  revalidatePath("/cuenta/citas");
}

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/cuenta/datos");
  const { data, error } = parseForm(
    z.object({
      name: field.text("Nombre", 120),
      phone: z.union([z.literal("").transform(() => null), field.phone]),
    }),
    form,
  );
  if (error !== null) return { error };
  await getDb().update(users).set(data).where(eq(users.id, user.id));
  revalidatePath("/cuenta", "layout");
  return { ok: "Datos guardados." };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/cuenta/datos");
  const { data, error } = parseForm(
    z.object({ current: z.string().min(1, "Escribe tu contraseña actual.").max(200), password: field.password }),
    form,
  );
  if (error !== null) return { error };
  if (!(await allow(`clave:${user.id}`, 10, 15))) return { error: "Demasiados intentos. Espera 15 minutos." };
  if (!(await verifyPassword(data.current, user.passwordHash)))
    return { error: "La contraseña actual no es correcta." };
  const db = getDb();
  await db.update(users).set({ passwordHash: await hashPassword(data.password) }).where(eq(users.id, user.id));
  await db.delete(sessions).where(eq(sessions.userId, user.id));
  await createSession(user.id);
  return { ok: "Contraseña cambiada." };
}

export async function openTicket(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/cuenta/soporte");
  const { data, error } = parseForm(
    z.object({ subject: field.text("Asunto", 150), body: field.text("Mensaje", 4000) }),
    form,
  );
  if (error !== null) return { error };
  if (!(await allow(`consulta:${user.id}`, 10, 60)))
    return { error: "Has abierto muchas consultas seguidas. Espera un rato." };
  const ticket = await getDb().transaction(async (tx) => {
    const [row] = await tx.insert(tickets).values({ userId: user.id, subject: data.subject }).returning();
    await tx
      .insert(ticketMessages)
      .values({ ticketId: row.id, authorId: user.id, fromStaff: false, body: data.body });
    return row;
  });
  await notifyAdmin(
    `Consulta n.º ${ticket.number}: ${ticket.subject}`,
    `${data.body}\n\nResponde aquí: ${siteUrl()}/soporte/${ticket.id}`,
  );
  redirect(`/cuenta/soporte/${ticket.id}`);
}

export async function replyToMyTicket(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/cuenta/soporte");
  const { data, error } = parseForm(z.object({ id: field.id, body: field.text("Mensaje", 4000) }), form);
  if (error !== null) return { error };
  if (!(await allow(`mensaje:${user.id}`, 30, 60)))
    return { error: "Has enviado muchos mensajes seguidos. Espera un rato." };
  const found = await getDb().transaction(async (tx) => {
    const [ticket] = await tx
      .update(tickets)
      .set({ status: "open", updatedAt: new Date() })
      .where(and(eq(tickets.id, data.id), eq(tickets.userId, user.id)))
      .returning();
    if (ticket)
      await tx
        .insert(ticketMessages)
        .values({ ticketId: ticket.id, authorId: user.id, fromStaff: false, body: data.body });
    return Boolean(ticket);
  });
  if (!found) return { error: "No encontramos esa consulta." };
  revalidatePath(`/cuenta/soporte/${data.id}`);
  return { ok: "Mensaje enviado." };
}

export async function sendProposal(_: FormState, form: FormData): Promise<FormState> {
  const { data, error } = parseForm(
    z.object({
      kind: z.enum(["colaboracion", "patrocinio", "donacion"], { error: "Elige un tipo de propuesta." }),
      name: field.text("Nombre", 120),
      email: field.email,
      phone: z.union([z.literal("").transform(() => null), field.phone]),
      organization: field.optional("Empresa o proyecto", 150),
      message: field.text("Tu propuesta", 4000),
    }),
    form,
  );
  if (error !== null) return { error };
  const ok = { ok: "Propuesta enviada. Te responderemos por correo." };
  if (form.get("web")) return ok; // Campo trampa: solo lo rellenan los bots.
  if (!(await allow(`propuesta:${await clientIp()}`, 5, 60)))
    return { error: "Has enviado varias propuestas seguidas. Espera un rato." };
  await getDb().insert(proposals).values(data);
  await notifyAdmin(
    `Nueva propuesta de ${data.name}`,
    `${data.message}\n\nContacto: ${data.email}\nVerla en el panel: ${siteUrl()}/admin/propuestas`,
  );
  return ok;
}
