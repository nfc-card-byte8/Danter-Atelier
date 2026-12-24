import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { z } from "zod";
import { updateOrder } from "@/app/actions/admin";
import { getDb } from "@/db";
import { orderItems, orders, users, type OrderStatus } from "@/db/schema";
import { formatDateTime, orderStatusLabel } from "@/lib/format";
import { ActionForm } from "./action-form";
import { OrderDetail } from "./order-detail";
import { Field, PageTitle, Status } from "./ui";

const paidOptions: OrderStatus[] = ["paid", "preparing", "shipped", "delivered", "cancelled", "refunded"];

export async function OrderManager({ id }: { id: string }) {
  if (!z.uuid().safeParse(id).success) notFound();
  const db = getDb();
  const [row] = await db
    .select({ order: orders, user: { name: users.name, phone: users.phone } })
    .from(orders)
    .leftJoin(users, eq(users.id, orders.userId))
    .where(eq(orders.id, id));
  if (!row) notFound();
  const { order, user } = row;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id));
  const options = order.paidAt ? paidOptions : (["cancelled"] as const);
  return (
    <>
      <PageTitle aside={<Status status={order.status} label={orderStatusLabel[order.status]} />}>Pedido n.º {order.number}</PageTitle>
      <p>
        {user?.name ?? "Cuenta eliminada"}, <a href={`mailto:${order.email}`} className="enlace">{order.email}</a>
        <span className="block text-niebla">{order.paidAt ? `Pagado el ${formatDateTime(order.paidAt)}` : `Creado el ${formatDateTime(order.createdAt)}`}</span>
      </p>
      <OrderDetail order={order} items={items} />
      {(order.paidAt || order.status === "pending") && (
        <section className="panel max-w-2xl">
          <h2 className="mb-5 text-2xl">Actualizar pedido</h2>
          <ActionForm action={updateOrder} submit="Guardar cambios" pendingLabel="Guardando…">
            <input type="hidden" name="id" value={id} />
            <Field label="Estado" hint="El dinero se devuelve desde Stripe. Marcarlo aquí solo cambia el estado y repone las unidades.">
              <select name="status" defaultValue={order.status} className="entrada">
                {options.map((s) => <option key={s} value={s}>{orderStatusLabel[s]}</option>)}
              </select>
            </Field>
            {order.paidAt && (
              <Field label="Seguimiento" hint="Enlace o número del transportista. Lo verá el cliente.">
                <input name="tracking" maxLength={300} defaultValue={order.tracking ?? ""} className="entrada" />
              </Field>
            )}
          </ActionForm>
        </section>
      )}
    </>
  );
}
