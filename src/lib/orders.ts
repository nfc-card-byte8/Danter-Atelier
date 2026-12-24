import "server-only";
import { and, eq, gte, isNotNull, isNull, sql } from "drizzle-orm";
import type Stripe from "stripe";
import { getDb } from "@/db";
import { orderItems, orders, products } from "@/db/schema";
import type { User } from "./auth";
import type { Cart } from "./cart";
import { sendEmails } from "./email";
import { formatPrice } from "./format";
import { getSettings } from "./settings";
import { siteUrl } from "./site-url";
import { getStripe } from "./stripe";

export class OutOfStock extends Error {}

/** Crea el pedido pendiente y aparta sus unidades en la misma transacción. */
export async function createOrder(user: User, cart: Cart) {
  return getDb().transaction(async (tx) => {
    const [order] = await tx
      .insert(orders)
      .values({
        userId: user.id,
        email: user.email,
        subtotalCents: cart.subtotalCents,
        shippingCents: cart.shippingCents,
        totalCents: cart.totalCents,
      })
      .returning();
    // Orden fijo para que dos compras simultáneas no se bloqueen entre sí.
    const lines = [...cart.lines].sort((a, b) => a.product.id.localeCompare(b.product.id));
    for (const line of lines) {
      const reserved = await tx
        .update(products)
        .set({ stock: sql`${products.stock} - ${line.qty}` })
        .where(and(eq(products.id, line.product.id), gte(products.stock, line.qty)))
        .returning({ id: products.id });
      if (line.product.stock !== null && reserved.length === 0) throw new OutOfStock(line.product.name);
      await tx.insert(orderItems).values({
        orderId: order.id,
        productId: line.product.id,
        name: line.product.name,
        ref: line.product.ref,
        size: line.size || null,
        image: line.product.images[0] ?? null,
        priceCents: line.priceCents,
        quantity: line.qty,
        stockReserved: reserved.length > 0,
      });
    }
    return order;
  });
}

/** Anula un pedido sin pagar y devuelve sus unidades. No hace nada si ya no está pendiente. */
export async function releaseOrder(orderId: string) {
  await getDb().transaction(async (tx) => {
    const [order] = await tx
      .update(orders)
      .set({ status: "cancelled" })
      .where(and(eq(orders.id, orderId), eq(orders.status, "pending")))
      .returning();
    if (order) await restock(tx, orderId);
  });
}

type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

export async function restock(tx: Tx, orderId: string) {
  const items = await tx
    .update(orderItems)
    .set({ stockReserved: false })
    .where(and(eq(orderItems.orderId, orderId), eq(orderItems.stockReserved, true)))
    .returning();
  for (const item of items) {
    if (!item.productId) continue;
    await tx
      .update(products)
      .set({ stock: sql`${products.stock} + ${item.quantity}` })
      .where(and(eq(products.id, item.productId), isNotNull(products.stock)));
  }
}

/** Cierra en Stripe los pagos que el cliente dejó a medias y libera sus unidades. */
export async function abandonPendingOrders(userId: string) {
  const pending = await getDb()
    .select()
    .from(orders)
    .where(and(eq(orders.userId, userId), eq(orders.status, "pending")));
  for (const order of pending) {
    if (order.stripeSessionId && !(await expireSession(order.stripeSessionId))) continue;
    await releaseOrder(order.id);
  }
}

/** true si el pago ya no puede completarse; false si se completó o sigue en curso. */
export async function expireSession(sessionId: string): Promise<boolean> {
  const stripe = getStripe();
  try {
    await stripe.checkout.sessions.expire(sessionId);
    return true;
  } catch {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    return session.status === "expired";
  }
}

/** Marca el pedido como pagado. Es seguro llamarla varias veces para el mismo pago. */
export async function fulfilOrder(session: Stripe.Checkout.Session) {
  const orderId = session.metadata?.orderId;
  if (!orderId || session.payment_status === "unpaid") return;
  const shipping = session.collected_information?.shipping_details;
  const a = shipping?.address;
  const intent = session.payment_intent;
  const [order] = await getDb()
    .update(orders)
    .set({
      status: "paid",
      paidAt: new Date(),
      stripePaymentIntentId: typeof intent === "string" ? intent : (intent?.id ?? null),
      shippingName: shipping?.name ?? session.customer_details?.name ?? null,
      shippingPhone: session.customer_details?.phone ?? null,
      shippingAddress: a
        ? [a.line1, a.line2, [a.postal_code, a.city].filter(Boolean).join(" "), a.state, a.country]
            .filter(Boolean)
            .join("\n")
        : null,
    })
    .where(and(eq(orders.id, orderId), isNull(orders.paidAt)))
    .returning();
  if (!order) return;

  const { contactEmail } = await getSettings();
  const total = formatPrice(order.totalCents);
  await sendEmails([
    {
      to: order.email,
      subject: `Tu pedido n.º ${order.number} en Danter Atelier`,
      text: `Hemos recibido el pago de ${total} de tu pedido n.º ${order.number}.\n\nPuedes seguirlo aquí: ${siteUrl()}/cuenta/pedidos/${order.id}`,
    },
    ...(contactEmail
      ? [
          {
            to: contactEmail,
            subject: `Nuevo pedido n.º ${order.number}: ${total}`,
            text: `Prepáralo desde el panel: ${siteUrl()}/admin/pedidos/${order.id}`,
          },
        ]
      : []),
  ]);
}
