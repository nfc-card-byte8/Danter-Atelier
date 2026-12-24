import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { Empty, PageTitle, Status } from "@/components/ui";
import { getDb } from "@/db";
import { orders } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatDate, formatPrice, orderStatusLabel } from "@/lib/format";

export default async function MyOrders() {
  const user = await requireUser("/cuenta/pedidos");
  const list = await getDb().select().from(orders).where(eq(orders.userId, user.id)).orderBy(desc(orders.createdAt));
  return (
    <>
      <PageTitle>Pedidos</PageTitle>
      {list.length === 0 ? (
        <Empty><p>Aún no has hecho ningún pedido.</p><Link href="/tienda" className="boton">Ver colecciones</Link></Empty>
      ) : (
        <ul>
          {list.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b py-4">
              <div>
                <Link href={`/cuenta/pedidos/${o.id}`} className="enlace">Pedido n.º {o.number}</Link>
                <p className="text-niebla">{formatDate(o.createdAt)}</p>
              </div>
              <div className="flex items-center gap-5"><Status status={o.status} label={orderStatusLabel[o.status]} /><span>{formatPrice(o.totalCents)}</span></div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
