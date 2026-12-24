import { and, asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { replyToMyTicket } from "@/app/actions/account";
import { ActionForm } from "@/components/action-form";
import { TicketThread } from "@/components/ticket-thread";
import { Field, PageTitle, Status } from "@/components/ui";
import { getDb } from "@/db";
import { ticketMessages, tickets } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { ticketStatusLabel } from "@/lib/format";

export default async function MyTicket({ params }: PageProps<"/cuenta/soporte/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/cuenta/soporte/${id}`);
  if (!z.uuid().safeParse(id).success) notFound();
  const db = getDb();
  const [ticket] = await db.select().from(tickets).where(and(eq(tickets.id, id), eq(tickets.userId, user.id)));
  if (!ticket) notFound();
  const messages = await db.select().from(ticketMessages).where(eq(ticketMessages.ticketId, id)).orderBy(asc(ticketMessages.createdAt));
  return (
    <>
      <p><Link href="/cuenta/soporte" className="enlace">Todas mis consultas</Link></p>
      <PageTitle aside={<Status status={ticket.status} label={ticketStatusLabel[ticket.status]} />}>{ticket.subject}</PageTitle>
      <TicketThread messages={messages} viewer="customer" />
      <div className="panel">
        <ActionForm action={replyToMyTicket} submit="Enviar mensaje" pendingLabel="Enviando…" resetOnOk>
          <input type="hidden" name="id" value={id} />
          <Field label="Tu mensaje"><textarea name="body" required maxLength={4000} className="entrada" /></Field>
        </ActionForm>
      </div>
    </>
  );
}
