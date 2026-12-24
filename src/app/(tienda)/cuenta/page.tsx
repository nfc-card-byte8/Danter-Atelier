import { and, asc, desc, eq, gte, inArray } from "drizzle-orm";
import Link from "next/link";
import { PageTitle, Status } from "@/components/ui";
import { getDb } from "@/db";
import { appointments, orders } from "@/db/schema";
import { isMember, requireUser } from "@/lib/auth";
import { appointmentStatusLabel, formatDay, formatPrice, orderStatusLabel } from "@/lib/format";
import { madridMoment } from "@/lib/slots";

export default async function Account() {
  const user = await requireUser();
  const db = getDb();
  const [[order], [appointment]] = await Promise.all([
    db.select().from(orders).where(eq(orders.userId, user.id)).orderBy(desc(orders.createdAt)).limit(1),
    db
      .select()
      .from(appointments)
      .where(and(eq(appointments.userId, user.id), gte(appointments.day, madridMoment(new Date()).day), inArray(appointments.status, ["pending", "confirmed"])))
      .orderBy(asc(appointments.day), asc(appointments.time))
      .limit(1),
  ]);
  return (
    <>
      <PageTitle>Hola, {user.name.split(" ")[0]}</PageTitle>
      <div className="grid gap-6 sm:grid-cols-2">
        <section className="panel grid content-start justify-items-start gap-3">
          <h2 className="text-2xl">Último pedido</h2>
          {order ? (
            <>
              <p>N.º {order.number}, {formatPrice(order.totalCents)}</p>
              <Status status={order.status} label={orderStatusLabel[order.status]} />
              <Link href={`/cuenta/pedidos/${order.id}`} className="enlace">Ver pedido</Link>
            </>
          ) : (
            <><p className="text-niebla">Aún no has hecho ninguno.</p><Link href="/tienda" className="enlace">Ver colecciones</Link></>
          )}
        </section>
        <section className="panel grid content-start justify-items-start gap-3">
          <h2 className="text-2xl">Próxima cita</h2>
          {appointment ? (
            <>
              <p className="first-letter:uppercase">{formatDay(appointment.day)}, {appointment.time}</p>
              <Status status={appointment.status} label={appointmentStatusLabel[appointment.status]} />
              <Link href="/cuenta/citas" className="enlace">Ver citas</Link>
            </>
          ) : (
            <><p className="text-niebla">No tienes ninguna cita.</p><Link href="/a-medida" className="enlace">Pedir cita</Link></>
          )}
        </section>
        <section className="panel grid content-start justify-items-start gap-3">
          <h2 className="text-2xl">Club Danter</h2>
          {isMember(user) ? (
            <><p>Suscripción activa.</p><Link href="/club" className="enlace">Ir al Club</Link></>
          ) : (
            <><p className="text-niebla">Catálogos, noticias y eventos cada mes.</p><Link href="/club" className="enlace">Conocer el Club</Link></>
          )}
        </section>
        <section className="panel grid content-start justify-items-start gap-3">
          <h2 className="text-2xl">Ayuda</h2>
          <p className="text-niebla">¿Algo no va bien con un pedido o una cita?</p>
          <Link href="/cuenta/soporte" className="enlace">Escribir a soporte</Link>
        </section>
      </div>
    </>
  );
}
