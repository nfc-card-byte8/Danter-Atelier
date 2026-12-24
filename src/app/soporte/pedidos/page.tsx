import type { Metadata } from "next";
import { OrderList } from "@/components/order-list";
import { requireStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "Pedidos" };

export default async function Orders({ searchParams }: PageProps<"/soporte/pedidos">) {
  await requireStaff();
  const { q } = await searchParams;
  return <OrderList q={typeof q === "string" ? q.trim().slice(0, 100) : ""} base="/soporte/pedidos" />;
}
