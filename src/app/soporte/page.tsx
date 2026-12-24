import { desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { Empty, PageTitle, Status } from "@/components/ui";
import { getDb } from "@/db";
import { tickets, users } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { formatDateTime, ticketStatusLabel } from "@/lib/format";

export default async function Tickets() {
  await requireStaff();
  const list = await getDb()
    .select({ t: tickets, name: users.name })
    .from(tickets)
    .innerJoin(users, eq(users.id, tickets.userId))
    .orderBy(sql`case ${tickets.status} when 'open' then 0 when 'answered' then 1 else 2 end`, desc(tickets.updatedAt))
    .limit(300);
  return (
    <>
      <PageTitle>Consultas</PageTitle>
      {list.length === 0 && <Empty><p>No hay consultas. Las que envíen los clientes aparecerán aquí.</p></Empty>}
      <ul>
        {list.map(({ t, name }) => (
          <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-4 first:pt-0">
            <div>
              <Link href={`/soporte/${t.id}`} className="enlace">{t.subject}</Link>
              <p className="text-niebla">N.º {t.number}, {name}, {formatDateTime(t.updatedAt)}</p>
            </div>
            <Status status={t.status} label={ticketStatusLabel[t.status]} />
          </li>
        ))}
      </ul>
    </>
  );
}
