import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { openTicket } from "@/app/actions/account";
import { ActionForm } from "@/components/action-form";
import { Field, PageTitle, Status } from "@/components/ui";
import { getDb } from "@/db";
import { tickets } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatDate, ticketStatusLabel } from "@/lib/format";

export default async function MyTickets() {
  const user = await requireUser("/cuenta/soporte");
  const list = await getDb().select().from(tickets).where(eq(tickets.userId, user.id)).orderBy(desc(tickets.updatedAt));
  return (
    <>
      <PageTitle>Ayuda</PageTitle>
      {list.length > 0 && (
        <ul>
          {list.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-4 first:pt-0">
              <div><Link href={`/cuenta/soporte/${t.id}`} className="enlace">{t.subject}</Link><p className="text-niebla">N.º {t.number}, {formatDate(t.updatedAt)}</p></div>
              <Status status={t.status} label={ticketStatusLabel[t.status]} />
            </li>
          ))}
        </ul>
      )}
      <section className="panel">
        <h2 className="mb-5 text-2xl">Nueva consulta</h2>
        <ActionForm action={openTicket} submit="Enviar consulta" pendingLabel="Enviando…">
          <Field label="Asunto"><input name="subject" required maxLength={150} className="entrada" /></Field>
          <Field label="Mensaje" hint="Si es sobre un pedido, incluye su número."><textarea name="body" required maxLength={4000} className="entrada" /></Field>
        </ActionForm>
      </section>
    </>
  );
}
