import type { Metadata } from "next";
import { AccountList } from "@/components/account-list";
import { PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Cuentas" };

export default async function Accounts({ searchParams }: PageProps<"/admin/cuentas">) {
  const [viewer, { q }] = await Promise.all([requireAdmin(), searchParams]);
  return (
    <>
      <PageTitle>Cuentas</PageTitle>
      <p className="max-w-2xl text-niebla">Para dar acceso a alguien de tu equipo, pídele que cree su cuenta en la tienda y cámbiale aquí el acceso.</p>
      <AccountList q={typeof q === "string" ? q.trim().slice(0, 100) : ""} viewer={viewer} />
    </>
  );
}
