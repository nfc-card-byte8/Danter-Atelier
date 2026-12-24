import { asc, desc } from "drizzle-orm";
import type { Metadata } from "next";
import { toggleProposal } from "@/app/actions/admin";
import { Empty, PageTitle } from "@/components/ui";
import { getDb } from "@/db";
import { proposals } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatDate, proposalKindLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Propuestas" };

export default async function Proposals() {
  await requireAdmin();
  const list = await getDb().select().from(proposals).orderBy(asc(proposals.handled), desc(proposals.createdAt)).limit(300);
  return (
    <>
      <PageTitle>Propuestas</PageTitle>
      {list.length === 0 && <Empty><p>Aquí verás las colaboraciones, los patrocinios y las donaciones que lleguen por el formulario.</p></Empty>}
      <ul>
        {list.map((p) => (
          <li key={p.id} className={`grid gap-3 border-b py-6 first:pt-0 ${p.handled ? "opacity-60" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl leading-tight">{p.name}{p.organization && `, ${p.organization}`}</h2>
                <p className="text-niebla">{proposalKindLabel[p.kind]}, {formatDate(p.createdAt)}</p>
              </div>
              <form action={toggleProposal}>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="handled" value={p.handled ? "0" : "1"} />
                <button className="boton boton-corto">{p.handled ? "Marcar pendiente" : "Marcar atendida"}</button>
              </form>
            </div>
            <p className="max-w-3xl break-words whitespace-pre-line">{p.message}</p>
            <p className="flex flex-wrap gap-x-6"><a href={`mailto:${p.email}`} className="enlace">{p.email}</a>{p.phone && <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`} className="enlace">{p.phone}</a>}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
