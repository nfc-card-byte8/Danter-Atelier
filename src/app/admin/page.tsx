import { and, asc, eq, gte, inArray, isNotNull, isNull, ne, sql } from "drizzle-orm";
import Link from "next/link";
import { PageTitle, Status } from "@/components/ui";
import { getDb } from "@/db";
import { appointments, orders, products, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { emailEnabled } from "@/lib/email";
import { appointmentStatusLabel, formatDay, formatPrice } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { madridMoment } from "@/lib/slots";
import { stripeEnabled, stripeTestMode } from "@/lib/stripe";

export default async function Dashboard() {
  await requireAdmin();
  const db = getDb();
  const today = madridMoment(new Date()).day;
  const [settings, [sales], [members], [noPrice], next] = await Promise.all([
    getSettings(),
    db
      .select({
        total: sql<number>`coalesce(sum(${orders.totalCents}), 0)::int`,
        count: sql<number>`count(*)::int`,
      })
      .from(orders)
      .where(
        and(
          isNotNull(orders.paidAt),
          ne(orders.status, "refunded"),
          ne(orders.status, "cancelled"),
          sql`${orders.paidAt} >= date_trunc('month', now() at time zone 'Europe/Madrid') at time zone 'Europe/Madrid'`,
        ),
      ),
    db.select({ n: sql<number>`count(*)::int` }).from(users).where(inArray(users.subscriptionStatus, ["active", "trialing"])),
    db.select({ n: sql<number>`count(*)::int` }).from(products).where(and(isNull(products.priceCents), eq(products.published, true))),
    db
      .select({ a: appointments, name: users.name })
      .from(appointments)
      .innerJoin(users, eq(users.id, appointments.userId))
      .where(and(gte(appointments.day, today), inArray(appointments.status, ["pending", "confirmed"])))
      .orderBy(asc(appointments.day), asc(appointments.time))
      .limit(6),
  ]);
  const todo: [boolean, string, string | null][] = [
    [noPrice.n > 0, `${noPrice.n} ${noPrice.n === 1 ? "pieza sin precio no se puede" : "piezas sin precio no se pueden"} comprar.`, "/admin/productos"],
    [!stripeEnabled(), "Falta la clave de Stripe (STRIPE_SECRET_KEY) para cobrar.", null],
    [stripeEnabled() && !process.env.STRIPE_WEBHOOK_SECRET, "Falta el webhook de Stripe (STRIPE_WEBHOOK_SECRET) para recibir los avisos de pago.", null],
    [stripeTestMode(), "Stripe está en modo de prueba: los pagos no cobran dinero real.", null],
    [!settings.whatsapp, "Añade tu WhatsApp para que aparezca el botón de chat.", "/admin/ajustes"],
    [!settings.legalName || !settings.taxId || !settings.address, "Completa los datos legales del atelier.", "/admin/ajustes"],
    [!emailEnabled(), "Los correos automáticos están desactivados (RESEND_API_KEY y EMAIL_FROM).", null],
  ];
  const pending = todo.filter(([show]) => show);
  return (
    <>
      <PageTitle>Resumen</PageTitle>
      <dl className="grid gap-6 sm:grid-cols-3">
        {[
          ["Ventas de este mes", formatPrice(sales.total)],
          ["Pedidos de este mes", sales.count],
          ["Suscriptores del Club", members.n],
        ].map(([label, value]) => (
          <div key={label} className="border-l-2 border-oro pl-4">
            <dt className="text-niebla">{label}</dt>
            <dd className="font-titulo text-4xl">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="panel">
          <h2 className="text-2xl">Próximas citas</h2>
          {next.length === 0 ? (
            <p className="mt-3 text-niebla">No hay citas pendientes.</p>
          ) : (
            <ul className="mt-2">
              {next.map(({ a, name }) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-3">
                  <span>{name}, {formatDay(a.day)}, {a.time}</span>
                  <Status status={a.status} label={appointmentStatusLabel[a.status]} />
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/citas" className="enlace mt-4 inline-block">Abrir calendario</Link>
        </section>
        {pending.length > 0 && (
          <section className="panel">
            <h2 className="text-2xl">Por completar</h2>
            <ul className="mt-2">
              {pending.map(([, text, href]) => (
                <li key={text} className="border-b py-3">{href ? <Link href={href} className="enlace">{text}</Link> : text}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
