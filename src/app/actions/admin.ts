"use server";

import { and, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import {
  appointments,
  availability,
  blockedDays,
  collections,
  orders,
  posts,
  products,
  proposals,
  sessions,
  users,
} from "@/db/schema";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { isUniqueViolation } from "@/lib/db-errors";
import { emailEnabled, sendEmails } from "@/lib/email";
import { formatDay, parsePrice, slugify } from "@/lib/format";
import { field, parseForm, type FormState } from "@/lib/forms";
import { expireSession, releaseOrder, restock } from "@/lib/orders";
import { saveSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/site-url";

const refresh = () => revalidatePath("/", "layout");
const idOnly = z.object({ id: field.id });

/* Productos */

const imageUrl = z.string().regex(/^\/(media\/[0-9a-f-]{36}|catalogo\/[\w-]+\.(jpg|png|webp))$/);

const price = z.string().transform((value, ctx) => {
  if (value.trim() === "") return null;
  const cents = parsePrice(value);
  if (cents === null || cents < 50) {
    ctx.addIssue({ code: "custom", message: "Escribe un precio válido, por ejemplo 1.850 o 89,90." });
    return z.NEVER;
  }
  return cents;
});

const productSchema = z.object({
  id: z.union([field.id, z.literal("")]),
  ref: field.text("Referencia", 40),
  name: field.text("Nombre", 150),
  description: field.text("Descripción", 4000),
  use: field.optional("Uso sugerido", 200),
  collectionSlug: z.string().max(80).transform((v) => v || null),
  price,
  sizes: z.string().max(300).transform((v) => [
    ...new Set(v.split(",").map((s) => s.trim().slice(0, 40)).filter(Boolean)),
  ]),
  stock: z.union([
    z.literal("").transform(() => null),
    z.coerce
      .number({ error: "Las unidades deben ser un número entero." })
      .int("Las unidades deben ser un número entero.")
      .min(0, "Las unidades no pueden ser negativas.")
      .max(100000, "Son demasiadas unidades."),
  ]),
  position: z.coerce.number().int().min(-10000).max(10000).catch(0),
  published: z.string().optional().transform(Boolean),
  featured: z.string().optional().transform(Boolean),
});

export async function saveProduct(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, error } = parseForm(productSchema, form);
  if (error !== null) return { error };
  const images = z.array(imageUrl).max(12).safeParse(form.getAll("images"));
  if (!images.success) return { error: "Hay una foto que no es válida. Quítala y vuelve a subirla." };

  const { id, price: priceCents, ...rest } = data;
  const values = { ...rest, priceCents, images: images.data };
  const db = getDb();
  if (id) {
    const updated = await db.update(products).set(values).where(eq(products.id, id)).returning();
    if (!updated.length) return { error: "Este producto ya no existe." };
    refresh();
    return { ok: "Producto guardado." };
  }
  const base = slugify(data.name) || "pieza";
  for (let n = 1; ; n++) {
    try {
      await db.insert(products).values({ ...values, slug: n === 1 ? base : `${base}-${n}` });
      break;
    } catch (e) {
      if (!isUniqueViolation(e) || n >= 50) throw e;
    }
  }
  refresh();
  redirect("/admin/productos?creado=1");
}

export async function deleteProduct(form: FormData) {
  await requireAdmin();
  const { data } = parseForm(idOnly, form);
  if (!data) return;
  await getDb().delete(products).where(eq(products.id, data.id));
  refresh();
  redirect("/admin/productos?eliminado=1");
}

export async function saveCollection(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, error } = parseForm(
    z.object({
      slug: z.string().max(80),
      name: field.text("Nombre", 100),
      menuLabel: field.optional("Nombre en el menú", 30),
      position: z.coerce.number().int().min(-10000).max(10000).catch(0),
    }),
    form,
  );
  if (error !== null) return { error };
  const { slug, ...values } = data;
  const db = getDb();
  if (slug) {
    await db.update(collections).set(values).where(eq(collections.slug, slug));
  } else {
    const created = await db
      .insert(collections)
      .values({ ...values, slug: slugify(data.name) || "coleccion" })
      .onConflictDoNothing()
      .returning();
    if (!created.length) return { error: "Ya existe una colección con ese nombre." };
  }
  refresh();
  return { ok: slug ? "Colección guardada." : "Colección creada." };
}

export async function deleteCollection(form: FormData) {
  await requireAdmin();
  await getDb().delete(collections).where(eq(collections.slug, String(form.get("id"))));
  refresh();
}

/* Pedidos (también los gestiona soporte) */

export async function updateOrder(_: FormState, form: FormData): Promise<FormState> {
  await requireStaff();
  const { data, error } = parseForm(
    z.object({
      id: field.id,
      status: z.enum(["paid", "preparing", "shipped", "delivered", "cancelled", "refunded"], {
        error: "Elige un estado.",
      }),
      tracking: field.optional("Seguimiento", 300),
    }),
    form,
  );
  if (error !== null) return { error };
  const db = getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, data.id));
  if (!order) return { error: "No encontramos ese pedido." };

  if (!order.paidAt) {
    if (data.status !== "cancelled") return { error: "Este pedido no está pagado. Solo se puede cancelar." };
    if (order.stripeSessionId && !(await expireSession(order.stripeSessionId)))
      return { error: "El cliente está completando el pago. Espera unos minutos." };
    await releaseOrder(order.id);
  } else {
    await db.transaction(async (tx) => {
      await tx.update(orders).set({ status: data.status, tracking: data.tracking }).where(eq(orders.id, data.id));
      if (data.status === "cancelled" || data.status === "refunded") await restock(tx, data.id);
    });
    if (data.status === "shipped" && order.status !== "shipped")
      await sendEmails([
        {
          to: order.email,
          subject: `Tu pedido n.º ${order.number} va de camino`,
          text: `${data.tracking ? `Seguimiento: ${data.tracking}\n\n` : ""}Consúltalo aquí: ${siteUrl()}/cuenta/pedidos/${order.id}`,
        },
      ]);
  }
  refresh();
  return { ok: "Pedido actualizado." };
}

/* Citas */

export async function setAppointmentStatus(form: FormData) {
  await requireAdmin();
  const { data } = parseForm(
    z.object({ id: field.id, status: z.enum(["confirmed", "done", "cancelled"]) }),
    form,
  );
  if (!data) return;
  const db = getDb();
  const [appointment] = await db
    .update(appointments)
    .set({ status: data.status })
    // Una cita cancelada no se reactiva: su hora puede estar ya ocupada.
    .where(and(eq(appointments.id, data.id), ne(appointments.status, "cancelled")))
    .returning();
  if (appointment && data.status !== "done") {
    const [user] = await db.select().from(users).where(eq(users.id, appointment.userId));
    const when = `${formatDay(appointment.day)} a las ${appointment.time}`;
    const confirmed = data.status === "confirmed";
    await sendEmails([
      {
        to: user.email,
        subject: confirmed ? `Cita confirmada: ${when}` : `Cita cancelada: ${when}`,
        text: confirmed
          ? `Te esperamos el ${when}.\n\nTus citas: ${siteUrl()}/cuenta/citas`
          : `Hemos tenido que cancelar tu cita del ${when}.\n\nElige otra hora aquí: ${siteUrl()}/a-medida`,
      },
    ]);
  }
  refresh();
}

export async function moveAppointment(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, error } = parseForm(z.object({ id: field.id, day: field.day, time: field.time }), form);
  if (error !== null) return { error };
  const db = getDb();
  let moved;
  try {
    [moved] = await db
      .update(appointments)
      .set({ day: data.day, time: data.time })
      .where(and(eq(appointments.id, data.id), inArray(appointments.status, ["pending", "confirmed"])))
      .returning();
  } catch (e) {
    if (isUniqueViolation(e)) return { error: "Ya hay otra cita a esa hora." };
    throw e;
  }
  if (!moved) return { error: "Esta cita ya no se puede mover." };
  const [user] = await db.select().from(users).where(eq(users.id, moved.userId));
  const when = `${formatDay(moved.day)} a las ${moved.time}`;
  await sendEmails([
    {
      to: user.email,
      subject: `Tu cita cambia al ${when}`,
      text: `Tu nueva cita es el ${when}.\n\nTus citas: ${siteUrl()}/cuenta/citas`,
    },
  ]);
  refresh();
  return { ok: "Cita movida." };
}

export async function addAvailability(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, error } = parseForm(
    z.object({ weekday: z.coerce.number().int().min(1).max(7), startTime: field.time, endTime: field.time }),
    form,
  );
  if (error !== null) return { error };
  if (data.endTime <= data.startTime) return { error: "La hora de cierre debe ser posterior a la de apertura." };
  await getDb().insert(availability).values(data);
  refresh();
  return { ok: "Horario añadido." };
}

export async function removeAvailability(form: FormData) {
  await requireAdmin();
  const { data } = parseForm(idOnly, form);
  if (data) await getDb().delete(availability).where(eq(availability.id, data.id));
  refresh();
}

export async function blockDay(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, error } = parseForm(z.object({ day: field.day, reason: field.optional("Motivo", 100) }), form);
  if (error !== null) return { error };
  await getDb()
    .insert(blockedDays)
    .values(data)
    .onConflictDoUpdate({ target: blockedDays.day, set: { reason: data.reason } });
  refresh();
  return { ok: "Día cerrado." };
}

export async function unblockDay(form: FormData) {
  await requireAdmin();
  const { data } = parseForm(z.object({ day: field.day }), form);
  if (data) await getDb().delete(blockedDays).where(eq(blockedDays.day, data.day));
  refresh();
}

/* Club */

export async function publishPost(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, error } = parseForm(
    z.object({
      kind: z.enum(["catalogo", "noticia", "evento"], { error: "Elige qué vas a publicar." }),
      title: field.text("Título", 150),
      body: field.text("Texto", 20000),
      link: z.union([
        z.literal("").transform(() => null),
        z.url({ protocol: /^https?$/, error: "El enlace debe empezar por https://" }),
      ]),
      eventDay: z.union([z.literal("").transform(() => null), field.day]),
    }),
    form,
  );
  if (error !== null) return { error };
  const image = z.array(imageUrl).max(1).safeParse(form.getAll("images"));
  if (!image.success) return { error: "Usa una sola foto." };
  const db = getDb();
  await db.insert(posts).values({ ...data, image: image.data[0] ?? null });
  refresh();

  if (!emailEnabled()) return { ok: "Publicado en el Club." };
  const members = await db
    .select({ email: users.email })
    .from(users)
    .where(inArray(users.subscriptionStatus, ["active", "trialing"]));
  if (!members.length) return { ok: "Publicado en el Club. Aún no hay suscriptores a los que avisar." };
  const sent = await sendEmails(
    members.map((m) => ({
      to: m.email,
      subject: `Club Danter: ${data.title}`,
      text: `${data.body}\n\n${data.link ? `${data.link}\n\n` : ""}Léelo en el Club: ${siteUrl()}/club\nGestiona tu suscripción: ${siteUrl()}/cuenta/suscripcion`,
    })),
  );
  return sent
    ? { ok: `Publicado y enviado a ${members.length} suscriptores.` }
    : { error: "Publicado en el Club, pero ha fallado el envío de algunos correos." };
}

export async function deletePost(form: FormData) {
  await requireAdmin();
  const { data } = parseForm(idOnly, form);
  if (data) await getDb().delete(posts).where(eq(posts.id, data.id));
  refresh();
}

/* Propuestas, cuentas y ajustes */

export async function toggleProposal(form: FormData) {
  await requireAdmin();
  const { data } = parseForm(z.object({ id: field.id, handled: z.enum(["0", "1"]) }), form);
  if (data)
    await getDb().update(proposals).set({ handled: data.handled === "1" }).where(eq(proposals.id, data.id));
  refresh();
}

export async function setRole(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const { data, error } = parseForm(
    z.object({ id: field.id, role: z.enum(["customer", "support", "admin"]) }),
    form,
  );
  if (error !== null) return { error };
  if (data.id === me.id) return { error: "No puedes cambiar tu propio acceso." };
  const db = getDb();
  await db.update(users).set({ role: data.role }).where(eq(users.id, data.id));
  await db.delete(sessions).where(eq(sessions.userId, data.id));
  refresh();
  return { ok: "Acceso cambiado." };
}

const socialUrl = (label: string) =>
  z.union([
    z.literal(""),
    z.url({ protocol: /^https$/, error: `Pega el enlace completo de ${label}, empezando por https://` }),
  ]);
const wholeNumber = (label: string, min: number, max: number) =>
  z.coerce
    .number({ error: `«${label}» debe ser un número.` })
    .int(`«${label}» debe ser un número entero.`)
    .min(min, `«${label}» debe ser ${min} como mínimo.`)
    .max(max, `«${label}» debe ser ${max} como máximo.`)
    .transform(String);
const amount = (label: string, empty: string) =>
  z.string().transform((value, ctx) => {
    if (!value.trim()) return empty;
    const cents = parsePrice(value);
    if (cents === null) {
      ctx.addIssue({ code: "custom", message: `Escribe un importe válido en «${label}».` });
      return z.NEVER;
    }
    return String(cents);
  });

export async function updateSettings(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, error } = parseForm(
    z.object({
      whatsapp: z.union([
        z.literal(""),
        z.string().trim().regex(/^\+[\d\s]{9,20}$/, "Escribe el WhatsApp con prefijo, por ejemplo +34 600 000 000."),
      ]),
      instagram: socialUrl("Instagram"),
      facebook: socialUrl("Facebook"),
      tiktok: socialUrl("TikTok"),
      youtube: socialUrl("YouTube"),
      contactEmail: z.union([z.literal(""), field.email]),
      address: z.string().trim().max(300),
      legalName: z.string().trim().max(200),
      taxId: z.string().trim().max(30),
      shippingCents: amount("Gastos de envío", "0"),
      freeShippingFromCents: amount("Envío gratis desde", ""),
      shippingCountries: z
        .string()
        .transform((v) => v.toUpperCase().split(/[\s,]+/).filter(Boolean).join(","))
        .pipe(z.string().regex(/^[A-Z]{2}(,[A-Z]{2})*$/, "Escribe los países con su código de dos letras: ES, PT.")),
      slotMinutes: wholeNumber("Duración de la cita", 10, 480),
      bookingNoticeHours: wholeNumber("Antelación mínima", 0, 720),
      bookingDaysAhead: wholeNumber("Días de agenda", 1, 365),
    }),
    form,
  );
  if (error !== null) return { error };
  await saveSettings(data);
  refresh();
  return { ok: "Ajustes guardados." };
}
