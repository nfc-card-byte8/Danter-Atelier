import { eq } from "drizzle-orm";
import type Stripe from "stripe";
import { getDb } from "@/db";
import { orders } from "@/db/schema";
import { fulfilOrder, releaseOrder } from "@/lib/orders";
import { getStripe, syncSubscription } from "@/lib/stripe";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return new Response("Falta STRIPE_WEBHOOK_SECRET", { status: 503 });

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(
      await request.text(),
      request.headers.get("stripe-signature") ?? "",
      secret,
    );
  } catch {
    return new Response("Firma no válida", { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      if (session.mode === "payment") await fulfilOrder(session);
      else if (session.subscription) await syncSubscription(idOf(session.subscription));
      break;
    }
    case "checkout.session.expired":
    case "checkout.session.async_payment_failed": {
      const orderId = event.data.object.metadata?.orderId;
      if (orderId) await releaseOrder(orderId);
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await syncSubscription(event.data.object.id);
      break;
    case "charge.refunded": {
      const charge = event.data.object;
      if (charge.refunded && charge.payment_intent) {
        await getDb()
          .update(orders)
          .set({ status: "refunded" })
          .where(eq(orders.stripePaymentIntentId, idOf(charge.payment_intent)));
      }
      break;
    }
  }
  return Response.json({ received: true });
}

const idOf = (value: string | { id: string }) => (typeof value === "string" ? value : value.id);
