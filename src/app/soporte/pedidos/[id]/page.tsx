import type { Metadata } from "next";
import { OrderManager } from "@/components/order-manager";
import { requireStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "Pedido" };

export default async function Order({ params }: PageProps<"/soporte/pedidos/[id]">) {
  await requireStaff();
  return <OrderManager id={(await params).id} />;
}
