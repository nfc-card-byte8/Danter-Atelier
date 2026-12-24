"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { ticketMessages, tickets, users } from "@/db/schema";
import { createResetToken, requireStaff } from "@/lib/auth";
import { sendEmails } from "@/lib/email";
import { field, parseForm, type FormState } from "@/lib/forms";
import { siteUrl } from "@/lib/site-url";

export async function answerTicket(_: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff();
  const { data, error } = parseForm(z.object({ id: field.id, body: field.text("Respuesta", 4000) }), form);
  if (error !== null) return { error };
  const db = getDb();
  const ticket = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(tickets)
      .set({ status: "answered", updatedAt: new Date() })
      .where(eq(tickets.id, data.id))
      .returning();
    if (row)
      await tx
        .insert(ticketMessages)
        .values({ ticketId: row.id, authorId: staff.id, fromStaff: true, body: data.body });
    return row;
  });
  if (!ticket) return { error: "No encontramos esa consulta." };
  const [customer] = await db.select().from(users).where(eq(users.id, ticket.userId));
  await sendEmails([
    {
      to: customer.email,
      subject: `Respuesta a tu consulta n.º ${ticket.number}`,
      text: `${data.body}\n\nSigue la conversación aquí: ${siteUrl()}/cuenta/soporte/${ticket.id}`,
    },
  ]);
  revalidatePath("/soporte", "layout");
  return { ok: "Respuesta enviada." };
}

export async function setTicketStatus(form: FormData) {
  await requireStaff();
  const { data } = parseForm(z.object({ id: field.id, status: z.enum(["open", "closed"]) }), form);
  if (data) await getDb().update(tickets).set({ status: data.status }).where(eq(tickets.id, data.id));
  revalidatePath("/soporte", "layout");
}

/** Enlace para que el cliente cambie su contraseña. Soporte solo puede crearlo para clientes. */
export async function createResetLink(_: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff();
  const { data, error } = parseForm(z.object({ id: field.id }), form);
  if (error !== null) return { error };
  const [user] = await getDb().select().from(users).where(eq(users.id, data.id));
  if (!user) return { error: "No encontramos esa cuenta." };
  if (staff.role !== "admin" && user.role !== "customer")
    return { error: "Solo un administrador puede hacerlo con cuentas del equipo." };
  return { ok: `${siteUrl()}/restablecer/${await createResetToken(user.id)}` };
}
