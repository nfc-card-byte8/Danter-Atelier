import type { Metadata } from "next";
import { OrderManager } from "@/components/order-manager";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Pedido" };

export default async function Order({ params }: PageProps<"/admin/pedidos/[id]">) {
  await requireAdmin();
  return <OrderManager id={(await params).id} />;
}
