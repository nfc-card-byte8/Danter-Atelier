import { and, asc, between, eq, gte } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import {
  addAvailability,
  blockDay,
  moveAppointment,
  removeAvailability,
  setAppointmentStatus,
  unblockDay,
} from "@/app/actions/admin";
import { ActionForm } from "@/components/action-form";
import { ConfirmButton } from "@/components/confirm-button";
import { Icon } from "@/components/icons";
import { Field, PageTitle, Status } from "@/components/ui";
import { getDb } from "@/db";
import { appointments, availability, blockedDays, products, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { appointmentStatusLabel, formatDay } from "@/lib/format";
import { madridMoment, monthGrid, monthLabel, shiftMonth } from "@/lib/slots";

export const metadata: Metadata = { title: "Citas" };

const weekdays = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

export default async function Calendar({ searchParams }: PageProps<"/admin/citas">) {
  await requireAdmin();
  const params = await searchParams;
  const today = madridMoment(new Date()).day;
  const day = typeof params.dia === "string" && isDay(params.dia) ? params.dia : today;
  const month = typeof params.mes === "string" && isDay(`${params.mes}-01`) ? params.mes : day.slice(0, 7);
  const weeks = monthGrid(month);
  const db = getDb();
  const query = () =>
    db
      .select({ a: appointments, name: users.name, email: users.email, piece: products.name })
      .from(appointments)
      .innerJoin(users, eq(users.id, appointments.userId))
      .leftJoin(products, eq(products.id, appointments.productId));
  const [list, waiting, hours, blocked] = await Promise.all([
    query()
      .where(between(appointments.day, day < weeks[0][0] ? day : weeks[0][0], day > weeks.at(-1)![6] ? day : weeks.at(-1)![6]))
      .orderBy(asc(appointments.day), asc(appointments.time)),
    query()
      .where(and(eq(appointments.status, "pending"), gte(appointments.day, today)))
      .orderBy(asc(appointments.day), asc(appointments.time)),
    db.select().from(availability).orderBy(asc(availability.weekday), asc(availability.startTime)),
    db.select().from(blockedDays).where(gte(blockedDays.day, today)).orderBy(asc(blockedDays.day)),
  ]);
  const closed = new Map(blocked.map((b) => [b.day, b.reason]));
  const ofDay = list.filter(({ a }) => a.day === day);
  const arrow = "grid size-11 place-items-center text-oro hover:text-oro-claro";

  return (
    <>
      <PageTitle>Citas</PageTitle>
      {waiting.length > 0 && (
        <section className="panel">
          <h2 className="text-2xl">Por confirmar</h2>
          <ul>
            {waiting.map(({ a, name }) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-3">
                <Link href={`/admin/citas?dia=${a.day}`} className="enlace">{name}, {formatDay(a.day)}, {a.time}</Link>
                <StatusButton id={a.id} status="confirmed" label="Confirmar" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-8 xl:grid-cols-[1.5fr_1fr]">
        <section aria-label="Calendario">
          <div className="flex items-center justify-between">
            <h2 className="text-3xl first-letter:uppercase">{monthLabel(month)}</h2>
            <div className="flex items-center">
              <Link href="/admin/citas" className="enlace mr-3">Hoy</Link>
              <Link href={`/admin/citas?mes=${shiftMonth(month, -1)}&dia=${day}`} aria-label="Mes anterior" className={arrow}><Icon name="left" /></Link>
              <Link href={`/admin/citas?mes=${shiftMonth(month, 1)}&dia=${day}`} aria-label="Mes siguiente" className={arrow}><Icon name="right" /></Link>
            </div>
          </div>
          <table className="mt-3 w-full table-fixed border-collapse">
            <thead><tr>{weekdays.map((w) => <th key={w} abbr={w} className="pb-2 text-sm font-normal text-niebla">{w.slice(0, 3)}</th>)}</tr></thead>
            <tbody>
              {weeks.map((week) => (
                <tr key={week[0]}>
                  {week.map((d) => {
                    const active = list.filter(({ a }) => a.day === d && a.status !== "cancelled");
                    return (
                      <td key={d} className={`border p-0 align-top ${d.startsWith(month) ? "" : "opacity-40"}`}>
                        <Link
                          href={`/admin/citas?mes=${month}&dia=${d}`}
                          aria-current={d === day ? "date" : undefined}
                          aria-label={`${formatDay(d)}, ${active.length} ${active.length === 1 ? "cita" : "citas"}`}
                          className="block h-18 overflow-hidden p-1.5 hover:bg-noche-2 aria-[current]:bg-noche-3 sm:h-24"
                        >
                          <span className={d === today ? "inline-block bg-oro px-1.5 font-bold text-noche" : ""}>{Number(d.slice(8))}</span>
                          {closed.has(d) && <span className="block text-xs text-niebla">Cerrado</span>}
                          <span className="block text-xs text-oro-claro sm:hidden">{active.length > 0 && active.length}</span>
                          {active.slice(0, 2).map(({ a, name }) => (
                            <span key={a.id} className={`mt-0.5 block truncate text-xs max-sm:hidden ${a.status === "pending" ? "text-oro-claro" : "text-verde"}`}>{a.time} {name}</span>
                          ))}
                          {active.length > 2 && <span className="block text-xs text-niebla max-sm:hidden">y {active.length - 2} más</span>}
                        </Link>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="panel h-fit" aria-label="Citas del día">
          <h2 className="text-2xl first-letter:uppercase">{formatDay(day)}</h2>
          {closed.has(day) && <p className="mt-1 text-niebla">Cerrado{closed.get(day) && `: ${closed.get(day)}`}</p>}
          {ofDay.length === 0 && <p className="mt-3 text-niebla">No hay citas este día.</p>}
          <ul>
            {ofDay.map(({ a, name, email, piece }) => (
              <li key={a.id} className="grid gap-3 border-b py-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-titulo text-2xl leading-tight">{a.time}, {name}</p>
                  <Status status={a.status} label={appointmentStatusLabel[a.status]} />
                </div>
                <div className="text-niebla">
                  <p><a href={`tel:${a.phone.replace(/[^\d+]/g, "")}`} className="enlace">{a.phone}</a></p>
                  <p><a href={`mailto:${email}`} className="enlace break-all">{email}</a></p>
                  {piece && <p>Pieza: {piece}</p>}
                  {a.notes && <p className="mt-2 break-words whitespace-pre-line text-marfil">{a.notes}</p>}
                </div>
                {(a.status === "pending" || a.status === "confirmed") && (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {a.status === "pending" && <StatusButton id={a.id} status="confirmed" label="Confirmar" />}
                      {a.status === "confirmed" && <StatusButton id={a.id} status="done" label="Marcar realizada" />}
                      <ConfirmButton action={setAppointmentStatus} fields={{ id: a.id, status: "cancelled" }} label="Cancelar" question="¿Cancelar esta cita?" confirm="Sí, cancelar" />
                    </div>
                    <details>
                      <summary className="enlace">Cambiar día u hora</summary>
                      <ActionForm action={moveAppointment} submit="Mover cita" buttonClass="boton boton-corto" className="mt-3 grid gap-3">
                        <input type="hidden" name="id" value={a.id} />
                        <div className="grid grid-cols-2 gap-3">
                          <Field label="Día"><input type="date" name="day" required min={today} defaultValue={a.day} className="entrada" /></Field>
                          <Field label="Hora"><input type="time" name="time" required defaultValue={a.time} className="entrada" /></Field>
                        </div>
                      </ActionForm>
                    </details>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="panel">
          <h2 className="text-2xl">Horario semanal</h2>
          <p className="mt-1 text-niebla">Los clientes solo pueden pedir cita en estas horas.</p>
          <ul className="my-4">
            {hours.map((h) => (
              <li key={h.id} className="flex items-center justify-between border-b py-1">
                <span>{weekdays[h.weekday - 1]}, de {h.startTime} a {h.endTime}</span>
                <form action={removeAvailability}>
                  <input type="hidden" name="id" value={h.id} />
                  <button className="enlace min-h-11" aria-label={`Quitar ${weekdays[h.weekday - 1]} de ${h.startTime} a ${h.endTime}`}>Quitar</button>
                </form>
              </li>
            ))}
          </ul>
          <ActionForm action={addAvailability} submit="Añadir horario" buttonClass="boton boton-corto">
            <div className="grid grid-cols-3 gap-3">
              <Field label="Día"><select name="weekday" className="entrada">{weekdays.map((w, i) => <option key={w} value={i + 1}>{w}</option>)}</select></Field>
              <Field label="Desde"><input type="time" name="startTime" required className="entrada" /></Field>
              <Field label="Hasta"><input type="time" name="endTime" required className="entrada" /></Field>
            </div>
          </ActionForm>
        </section>
        <section className="panel">
          <h2 className="text-2xl">Días cerrados</h2>
          <p className="mt-1 text-niebla">Vacaciones, festivos o eventos. Las citas ya dadas no se cancelan solas.</p>
          <ul className="my-4">
            {blocked.map((b) => (
              <li key={b.day} className="flex items-center justify-between border-b py-1">
                <span><span className="inline-block first-letter:uppercase">{formatDay(b.day)}</span>{b.reason && `, ${b.reason}`}</span>
                <form action={unblockDay}>
                  <input type="hidden" name="day" value={b.day} />
                  <button className="enlace min-h-11" aria-label={`Abrir ${formatDay(b.day)}`}>Abrir</button>
                </form>
              </li>
            ))}
          </ul>
          <ActionForm action={blockDay} submit="Cerrar día" buttonClass="boton boton-corto" resetOnOk>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Día"><input type="date" name="day" required min={today} className="entrada" /></Field>
              <Field label="Motivo (opcional)"><input name="reason" maxLength={100} className="entrada" /></Field>
            </div>
          </ActionForm>
        </section>
      </div>
      <p className="text-niebla">La duración de la cita y la antelación mínima se cambian en <Link href="/admin/ajustes" className="enlace">Ajustes</Link>.</p>
    </>
  );
}

function isDay(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  return /^2\d{3}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function StatusButton({ id, status, label }: { id: string; status: string; label: string }) {
  return (
    <form action={setAppointmentStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button className="boton boton-corto boton-oro">{label}</button>
    </form>
  );
}
