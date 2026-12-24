"use server";

import { and, eq, isNotNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type Stripe from "stripe";
import { z } from "zod";
import { getDb } from "@/db";
import { favorites, orders, products } from "@/db/schema";
import { isMember, requireUser } from "@/lib/auth";
import { loadCart, MAX_QUANTITY, readCart, writeCart } from "@/lib/cart";
import { field, parseForm, type FormState } from "@/lib/forms";
import { abandonPendingOrders, createOrder, OutOfStock, releaseOrder } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { SUBSCRIPTION_CENTS } from "@/lib/settings-defaults";
import { siteUrl } from "@/lib/site-url";
import { ensureCustomer, getStripe, stripeEnabled, syncSubscription } from "@/lib/stripe";

export async function addToCart(_: FormState, form: FormData): Promise<FormState> {
  const { data, error } = parseForm(
    z.object({ productId: field.id, size: z.string().max(40).default("") }),
    form,
  );
  if (error !== null) return { error };
  const [product] = await getDb()
    .select()
    .from(products)
    .where(and(eq(products.id, data.productId), eq(products.published, true), isNotNull(products.priceCents)));
  if (!product) return { error: "Esta pieza ya no está a la venta." };
  if (product.sizes.length && !product.sizes.includes(data.size)) return { error: "Elige una talla." };
  const size = product.sizes.length ? data.size : "";

  const cart = await readCart();
  const inCart = cart.filter((e) => e.id === product.id).reduce((n, e) => n + e.qty, 0);
  if (product.stock !== null && inCart + 1 > product.stock)
    return { error: product.stock === 0 ? "Esta pieza está agotada." : "No quedan más unidades." };
  const line = cart.find((e) => e.id === product.id && e.size === size);
  if (line && line.qty >= MAX_QUANTITY) return { error: `El máximo son ${MAX_QUANTITY} unidades.` };
  if (line) line.qty += 1;
  else if (cart.length >= 30) return { error: "El carrito está lleno." };
  else cart.push({ id: product.id, size, qty: 1 });
  await writeCart(cart);
  return { ok: "Añadida al carrito." };
}

export async function setQuantity(form: FormData) {
  const { data } = parseForm(
    z.object({ id: field.id, size: z.string().max(40), qty: z.coerce.number().int().min(0).max(MAX_QUANTITY) }),
    form,
  );
  if (!data) return;
  const cart = await readCart();
  await writeCart(
    cart
      .map((e) => (e.id === data.id && e.size === data.size ? { ...e, qty: data.qty } : e))
      .filter((e) => e.qty > 0),
  );
}

export async function toggleFavorite(form: FormData) {
  const { data } = parseForm(z.object({ productId: field.id, path: z.string() }), form);
  if (!data) return;
  const user = await requireUser(data.path);
  const db = getDb();
  const removed = await db
    .delete(favorites)
    .where(and(eq(favorites.userId, user.id), eq(favorites.productId, data.productId)))
    .returning();
  if (!removed.length)
    await db.insert(favorites).values({ userId: user.id, productId: data.productId }).onConflictDoNothing();
  revalidatePath("/", "layout");
}

export async function checkout(): Promise<FormState> {
  const user = await requireUser("/carrito");
  if (!stripeEnabled())
    return { error: "El pago online aún no está activo. Escríbenos y cerramos el pedido contigo." };
  await abandonPendingOrders(user.id);
  const cart = await loadCart();
  if (cart.lines.length === 0) return { error: "Tu carrito está vacío." };
  const settings = await getSettings();

  let order;
  try {
    order = await createOrder(user, cart);
  } catch (e) {
    if (e instanceof OutOfStock) return { error: `No quedan unidades suficientes de «${e.message}».` };
    throw e;
  }

  let url: string | null;
  try {
    const session = await getStripe().checkout.sessions.create(
      {
        mode: "payment",
        customer: await ensureCustomer(user),
        customer_update: { shipping: "auto" },
        locale: "es",
        line_items: cart.lines.map((l) => ({
          quantity: l.qty,
          price_data: {
            currency: "eur",
            unit_amount: l.priceCents,
            product_data: { name: l.size ? `${l.product.name} (talla ${l.size})` : l.product.name },
          },
        })),
        shipping_address_collection: {
          allowed_countries: settings.shippingCountries.split(
            ",",
          ) as Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry[],
        },
        shipping_options: [
          {
            shipping_rate_data: {
              type: "fixed_amount",
              display_name: cart.shippingCents ? "Envío" : "Envío gratuito",
              fixed_amount: { amount: cart.shippingCents, currency: "eur" },
            },
          },
        ],
        phone_number_collection: { enabled: true },
        metadata: { orderId: order.id, userId: user.id },
        expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
        success_url: `${siteUrl()}/api/checkout/listo?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${siteUrl()}/api/checkout/cancelado`,
      },
      { idempotencyKey: `pedido-${order.id}` },
    );
    await getDb().update(orders).set({ stripeSessionId: session.id }).where(eq(orders.id, order.id));
    url = session.url;
  } catch (e) {
    console.error("No se pudo abrir el pago", e);
    await releaseOrder(order.id);
    return { error: "No hemos podido abrir el pago. Inténtalo de nuevo en unos minutos." };
  }
  redirect(url!);
}

export async function subscribe(): Promise<FormState> {
  const user = await requireUser("/club");
  if (isMember(user)) return { error: "Ya tienes una suscripción activa." };
  if (!stripeEnabled()) return { error: "La suscripción aún no está activa. Vuelve pronto." };
  let url: string | null;
  try {
    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      customer: await ensureCustomer(user),
      locale: "es",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: SUBSCRIPTION_CENTS,
            recurring: { interval: "month" },
            product_data: { name: "Club Danter" },
          },
        },
      ],
      metadata: { userId: user.id },
      success_url: `${siteUrl()}/api/checkout/listo?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl()}/club`,
    });
    url = session.url;
  } catch (e) {
    console.error("No se pudo abrir la suscripción", e);
    return { error: "No hemos podido abrir el pago. Inténtalo de nuevo en unos minutos." };
  }
  redirect(url!);
}

/** Cancela al final del periodo pagado, o deshace esa cancelación. */
export async function setSubscriptionCancelled(form: FormData) {
  const user = await requireUser("/cuenta/suscripcion");
  if (!user.subscriptionId || !isMember(user)) return;
  await getStripe().subscriptions.update(user.subscriptionId, {
    cancel_at_period_end: form.get("cancel") === "1",
  });
  await syncSubscription(user.subscriptionId);
  revalidatePath("/cuenta/suscripcion");
}

export async function openBillingPortal(): Promise<FormState> {
  const user = await requireUser("/cuenta/suscripcion");
  if (!user.stripeCustomerId || !stripeEnabled()) return { error: "Aún no tienes pagos registrados." };
  let url: string;
  try {
    const session = await getStripe().billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${siteUrl()}/cuenta/suscripcion`,
    });
    url = session.url;
  } catch (e) {
    console.error("No se pudo abrir el portal de Stripe", e);
    return { error: "No hemos podido abrir tus datos de pago. Escríbenos y te ayudamos." };
  }
  redirect(url);
}
