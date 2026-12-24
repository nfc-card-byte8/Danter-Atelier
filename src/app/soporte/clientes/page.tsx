import type { Metadata } from "next";
import { AccountList } from "@/components/account-list";
import { PageTitle } from "@/components/ui";
import { requireStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "Cuentas" };

export default async function Customers({ searchParams }: PageProps<"/soporte/clientes">) {
  const [viewer, { q }] = await Promise.all([requireStaff(), searchParams]);
  return (
    <>
      <PageTitle>Cuentas</PageTitle>
      <AccountList q={typeof q === "string" ? q.trim().slice(0, 100) : ""} viewer={viewer} />
    </>
  );
}
