import { asc, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { answerTicket, setTicketStatus } from "@/app/actions/support";
import { ActionForm } from "@/components/action-form";
import { TicketThread } from "@/components/ticket-thread";
import { Field, PageTitle, Status } from "@/components/ui";
import { getDb } from "@/db";
import { orders, ticketMessages, tickets, users } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { formatPrice, orderStatusLabel, ticketStatusLabel } from "@/lib/format";

export default async function Ticket({ params }: PageProps<"/soporte/[id]">) {
  await requireStaff();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const db = getDb();
  const [row] = await db
    .select({ ticket: tickets, user: { id: users.id, name: users.name, email: users.email, phone: users.phone } })
    .from(tickets)
    .innerJoin(users, eq(users.id, tickets.userId))
    .where(eq(tickets.id, id));
  if (!row) notFound();
  const { ticket, user } = row;
  const [messages, recent] = await Promise.all([
    db.select().from(ticketMessages).where(eq(ticketMessages.ticketId, id)).orderBy(asc(ticketMessages.createdAt)),
    db.select().from(orders).where(eq(orders.userId, user.id)).orderBy(desc(orders.createdAt)).limit(5),
  ]);
  const closed = ticket.status === "closed";
  return (
    <>
      <PageTitle aside={<Status status={ticket.status} label={ticketStatusLabel[ticket.status]} />}>{ticket.subject}</PageTitle>
      <div className="grid gap-8 xl:grid-cols-[1fr_18rem]">
        <div className="grid content-start gap-6">
          <TicketThread messages={messages} viewer="staff" />
          <div className="panel">
            <ActionForm action={answerTicket} submit="Enviar respuesta" pendingLabel="Enviando…" resetOnOk>
              <input type="hidden" name="id" value={id} />
              <Field label="Respuesta"><textarea name="body" required maxLength={4000} className="entrada" /></Field>
            </ActionForm>
          </div>
          <form action={setTicketStatus}>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="status" value={closed ? "open" : "closed"} />
            <button className="boton boton-corto">{closed ? "Reabrir consulta" : "Cerrar consulta"}</button>
          </form>
        </div>
        <aside className="panel grid h-fit gap-5">
          <div>
            <h2 className="text-xl">{user.name}</h2>
            <p><a href={`mailto:${user.email}`} className="enlace break-all">{user.email}</a></p>
            {user.phone && <p className="text-niebla">{user.phone}</p>}
          </div>
          <div>
            <h2 className="text-xl">Últimos pedidos</h2>
            {recent.length === 0 && <p className="text-niebla">No tiene pedidos.</p>}
            <ul>{recent.map((o) => <li key={o.id} className="py-1"><Link href={`/soporte/pedidos/${o.id}`} className="enlace">N.º {o.number}</Link> <span className="text-niebla">{formatPrice(o.totalCents)}, {orderStatusLabel[o.status].toLowerCase()}</span></li>)}</ul>
          </div>
        </aside>
      </div>
    </>
  );
}
