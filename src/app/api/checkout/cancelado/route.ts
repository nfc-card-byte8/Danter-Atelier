import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { abandonPendingOrders } from "@/lib/orders";

/** El cliente vuelve de Stripe sin pagar: se liberan las unidades apartadas. */
export async function GET() {
  const user = await requireUser("/carrito");
  await abandonPendingOrders(user.id);
  redirect("/carrito");
}
