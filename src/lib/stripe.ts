import "server-only";
import { eq } from "drizzle-orm";
import Stripe from "stripe";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import type { User } from "./auth";

export const stripeEnabled = () => Boolean(process.env.STRIPE_SECRET_KEY);

/** Con una clave de prueba no se cobra nada; la tienda lo avisa antes de pagar. */
export const stripeTestMode = () => /^(sk|rk)_test_/.test(process.env.STRIPE_SECRET_KEY ?? "");

let client: Stripe | undefined;
export function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("Falta la variable STRIPE_SECRET_KEY");
  return (client ??= new Stripe(process.env.STRIPE_SECRET_KEY));
}

const isMissing = (error: unknown) =>
  error instanceof Stripe.errors.StripeError && error.code === "resource_missing";

/** Cliente de Stripe del usuario. Lo vuelve a crear si no existe (p. ej. al pasar de pruebas a real). */
export async function ensureCustomer(user: User): Promise<string> {
  const stripe = getStripe();
  if (user.stripeCustomerId) {
    try {
      const customer = await stripe.customers.retrieve(user.stripeCustomerId);
      if (!customer.deleted) return customer.id;
    } catch (error) {
      if (!isMissing(error)) throw error;
    }
  }
  const customer = await stripe.customers.create({
    email: user.email,
    name: user.name,
    metadata: { userId: user.id },
  });
  await getDb()
    .update(users)
    .set({
      stripeCustomerId: customer.id,
      subscriptionId: null,
      subscriptionStatus: null,
      subscriptionEndsAt: null,
      subscriptionCancels: false,
    })
    .where(eq(users.id, user.id));
  return customer.id;
}

/** Copia a la base de datos el estado actual de la suscripción, leído de Stripe. */
export async function syncSubscription(subscriptionId: string) {
  const sub = await getStripe().subscriptions.retrieve(subscriptionId);
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const db = getDb();
  const [user] = await db.select().from(users).where(eq(users.stripeCustomerId, customerId));
  if (!user) return;
  const live = sub.status === "active" || sub.status === "trialing";
  // Un aviso sobre una suscripción antigua no debe pisar la vigente.
  if (user.subscriptionId && user.subscriptionId !== sub.id && !live) return;
  const end = sub.items.data[0]?.current_period_end;
  await db
    .update(users)
    .set({
      subscriptionId: sub.id,
      subscriptionStatus: sub.status,
      subscriptionEndsAt: end ? new Date(end * 1000) : null,
      subscriptionCancels: sub.cancel_at_period_end || sub.cancel_at !== null,
    })
    .where(eq(users.id, user.id));
}
