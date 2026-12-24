import { desc, eq, ilike, or, sql } from "drizzle-orm";
import Link from "next/link";
import { getDb } from "@/db";
import { orders, users } from "@/db/schema";
import { formatDate, formatPrice, orderStatusLabel } from "@/lib/format";
import { Empty, PageTitle, Status } from "./ui";

/** Listado de pedidos con buscador, compartido por administración y soporte. */
export async function OrderList({ q, base }: { q: string; base: "/admin/pedidos" | "/soporte/pedidos" }) {
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const list = await getDb()
    .select({ o: orders, name: users.name })
    .from(orders)
    .leftJoin(users, eq(users.id, orders.userId))
    .where(q ? or(ilike(orders.email, like), ilike(users.name, like), sql`${orders.number}::text = ${q.replace(/^#/, "")}`) : undefined)
    .orderBy(desc(orders.createdAt))
    .limit(200);
  return (
    <>
      <PageTitle>Pedidos</PageTitle>
      <form role="search" className="flex max-w-lg gap-2">
        <input type="search" name="q" defaultValue={q} aria-label="Buscar pedidos" placeholder="Número, nombre o correo" className="entrada" />
        <button className="boton">Buscar</button>
      </form>
      {list.length === 0 ? (
        <Empty><p>{q ? `Ningún pedido coincide con «${q}».` : "Aún no hay pedidos."}</p></Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="tabla">
            <thead><tr><th>Pedido</th><th>Cliente</th><th>Fecha</th><th>Estado</th><th>Total</th></tr></thead>
            <tbody>
              {list.map(({ o, name }) => (
                <tr key={o.id}>
                  <td><Link href={`${base}/${o.id}`} className="enlace whitespace-nowrap">N.º {o.number}</Link></td>
                  <td>{name ?? "Cuenta eliminada"}<span className="block text-sm text-niebla">{o.email}</span></td>
                  <td className="whitespace-nowrap">{formatDate(o.createdAt)}</td>
                  <td><Status status={o.status} label={orderStatusLabel[o.status]} /></td>
                  <td className="whitespace-nowrap">{formatPrice(o.totalCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
