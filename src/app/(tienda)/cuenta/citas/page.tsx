import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { cancelMyAppointment } from "@/app/actions/account";
import { ConfirmButton } from "@/components/confirm-button";
import { Empty, Notice, PageTitle, Status } from "@/components/ui";
import { getDb } from "@/db";
import { appointments, products } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { appointmentStatusLabel, formatDay } from "@/lib/format";
import { madridMoment } from "@/lib/slots";

export default async function MyAppointments({ searchParams }: PageProps<"/cuenta/citas">) {
  const [user, { nueva }] = await Promise.all([requireUser("/cuenta/citas"), searchParams]);
  const list = await getDb()
    .select({ a: appointments, piece: products.name })
    .from(appointments)
    .leftJoin(products, eq(products.id, appointments.productId))
    .where(eq(appointments.userId, user.id))
    .orderBy(desc(appointments.day), desc(appointments.time));
  const today = madridMoment(new Date()).day;
  return (
    <>
      {nueva && <Notice>Cita pedida. Verás aquí cuándo la confirmamos.</Notice>}
      <PageTitle aside={<Link href="/a-medida" className="boton">Pedir cita</Link>}>Citas</PageTitle>
      {list.length === 0 ? (
        <Empty><p>No tienes citas. Reserva una para encargar una prenda a medida.</p></Empty>
      ) : (
        <ul>
          {list.map(({ a, piece }) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-4 border-b py-5">
              <div>
                <p className="font-titulo text-2xl first-letter:uppercase">{formatDay(a.day)}, {a.time}</p>
                {piece && <p className="text-niebla">{piece}</p>}
                {a.notes && <p className="max-w-lg whitespace-pre-line text-niebla">{a.notes}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Status status={a.status} label={appointmentStatusLabel[a.status]} />
                {a.day >= today && (a.status === "pending" || a.status === "confirmed") && (
                  <ConfirmButton action={cancelMyAppointment} fields={{ id: a.id }} label="Cancelar cita" question="¿Cancelar esta cita?" confirm="Sí, cancelar" />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
