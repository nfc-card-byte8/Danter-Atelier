import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { writeCart } from "@/lib/cart";
import { fulfilOrder } from "@/lib/orders";
import { getStripe, syncSubscription } from "@/lib/stripe";

/** Vuelta desde Stripe. Confirma el pago al momento, sin esperar al webhook. */
export async function GET(request: Request) {
  const user = await requireUser();
  const sessionId = new URL(request.url).searchParams.get("session_id") ?? "";
  if (!sessionId.startsWith("cs_")) redirect("/cuenta");

  const session = await getStripe().checkout.sessions.retrieve(sessionId);
  if (session.metadata?.userId !== user.id) redirect("/cuenta");

  if (session.mode === "subscription") {
    const sub = session.subscription;
    if (sub) await syncSubscription(typeof sub === "string" ? sub : sub.id);
    redirect("/club?bienvenida=1");
  }
  await fulfilOrder(session);
  await writeCart([]);
  redirect(`/cuenta/pedidos/${session.metadata.orderId}?gracias=1`);
}
