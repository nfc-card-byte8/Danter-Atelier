"use client";

import Link from "next/link";
import { useState } from "react";
import { bookAppointment } from "@/app/actions/account";
import { formatDay } from "@/lib/format";
import { monthGrid, monthLabel, shiftMonth } from "@/lib/slots";
import { ActionForm } from "./action-form";
import { Icon } from "./icons";
import { Field } from "./ui";

export function BookingForm({
  slots,
  today,
  pieces,
  selectedPiece,
  phone,
  loginHref,
}: {
  slots: Record<string, string[]>;
  today: string;
  pieces: { id: string; name: string }[];
  selectedPiece: string;
  phone: string;
  loginHref: string | null;
}) {
  const days = Object.keys(slots);
  const firstMonth = today.slice(0, 7);
  const lastMonth = days.at(-1)?.slice(0, 7) ?? firstMonth;
  const [month, setMonth] = useState(days[0]?.slice(0, 7) ?? firstMonth);
  const [day, setDay] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);

  if (days.length === 0)
    return <p className="mt-10 max-w-xl text-lg">Ahora mismo no hay horas libres. Escríbenos y buscamos un hueco contigo.</p>;

  const times = day ? (slots[day] ?? []) : [];
  const arrow = "grid size-11 place-items-center text-oro hover:text-oro-claro disabled:opacity-30";
  return (
    <div className="mt-10 grid gap-12 lg:grid-cols-2 lg:gap-16">
      <section aria-label="Elige un día">
        <div className="flex items-center justify-between">
          <h2 className="text-3xl first-letter:uppercase" aria-live="polite">{monthLabel(month)}</h2>
          <div className="flex">
            <button className={arrow} aria-label="Mes anterior" disabled={month <= firstMonth} onClick={() => setMonth(shiftMonth(month, -1))}><Icon name="left" /></button>
            <button className={arrow} aria-label="Mes siguiente" disabled={month >= lastMonth} onClick={() => setMonth(shiftMonth(month, 1))}><Icon name="right" /></button>
          </div>
        </div>
        <table className="mt-4 w-full table-fixed border-separate border-spacing-1 text-center">
          <thead>
            <tr>
              {["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"].map((d) => (
                <th key={d} abbr={d} className="pb-2 text-sm font-normal text-niebla">{d.slice(0, 3)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {monthGrid(month).map((week) => (
              <tr key={week[0]}>
                {week.map((d) => (
                  <td key={d}>
                    {d.startsWith(month) && (
                      <button
                        type="button"
                        disabled={!slots[d]}
                        aria-pressed={d === day}
                        aria-label={formatDay(d)}
                        onClick={() => { setDay(d); setTime(null); }}
                        className="h-12 w-full border text-lg not-disabled:hover:border-oro disabled:cursor-default disabled:border-transparent disabled:text-niebla/45 aria-pressed:border-oro aria-pressed:bg-oro aria-pressed:font-bold aria-pressed:text-noche"
                      >
                        {Number(d.slice(8))}
                      </button>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-label="Elige hora y confirma" className="grid content-start gap-6">
        <h2 className="text-3xl first-letter:uppercase">{day ? formatDay(day) : "Elige un día en el calendario"}</h2>
        {day && (
          <div className="flex flex-wrap gap-2">
            {times.map((t) => (
              <button key={t} type="button" aria-pressed={t === time} onClick={() => setTime(t)} className="boton aria-pressed:bg-oro aria-pressed:font-bold aria-pressed:text-noche">
                {t}
              </button>
            ))}
          </div>
        )}
        {day && time && loginHref && (
          <div className="panel grid justify-items-start gap-4">
            <p>Entra o crea tu cuenta para reservar. Así podrás ver y cancelar tu cita.</p>
            <Link href={loginHref} className="boton boton-oro">Entrar para reservar</Link>
          </div>
        )}
        {day && time && !loginHref && (
          <ActionForm action={bookAppointment} submit={`Pedir cita a las ${time}`} pendingLabel="Reservando…">
            <input type="hidden" name="day" value={day} />
            <input type="hidden" name="time" value={time} />
            <Field label="Teléfono">
              <input name="phone" type="tel" autoComplete="tel" required defaultValue={phone} className="entrada" />
            </Field>
            <Field label="Pieza de partida (opcional)">
              <select name="productId" defaultValue={selectedPiece} className="entrada">
                <option value="">Una idea nueva</option>
                {pieces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </Field>
            <Field label="Qué tienes en mente (opcional)" hint="Ocasión, fecha en la que la necesitas, colores o tejidos.">
              <textarea name="notes" maxLength={2000} className="entrada" />
            </Field>
          </ActionForm>
        )}
      </section>
    </div>
  );
}
