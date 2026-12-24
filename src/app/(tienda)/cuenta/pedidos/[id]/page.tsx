import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { OrderDetail } from "@/components/order-detail";
import { Notice, PageTitle, Status } from "@/components/ui";
import { getDb } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { orderStatusLabel } from "@/lib/format";

export default async function MyOrder({ params, searchParams }: PageProps<"/cuenta/pedidos/[id]">) {
  const [{ id }, { gracias }] = await Promise.all([params, searchParams]);
  const user = await requireUser(`/cuenta/pedidos/${id}`);
  if (!z.uuid().safeParse(id).success) notFound();
  const db = getDb();
  const [order] = await db.select().from(orders).where(and(eq(orders.id, id), eq(orders.userId, user.id)));
  if (!order) notFound();
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id));
  return (
    <>
      {gracias && (order.paidAt ? (
        <Notice>Gracias por tu compra. Hemos recibido el pago y empezamos a preparar tu pedido.</Notice>
      ) : (
        <Notice tone="wait">Tu banco está procesando el pago. Actualizaremos el pedido en cuanto se confirme.</Notice>
      ))}
      <PageTitle aside={<Status status={order.status} label={orderStatusLabel[order.status]} />}>Pedido n.º {order.number}</PageTitle>
      <OrderDetail order={order} items={items} />
      <p><Link href="/cuenta/soporte" className="enlace">Tengo un problema con este pedido</Link></p>
    </>
  );
}
