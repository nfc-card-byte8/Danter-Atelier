import { eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { PanelShell } from "@/components/panel-shell";
import { getDb } from "@/db";
import { tickets } from "@/db/schema";
import { requireStaff } from "@/lib/auth";

export const metadata: Metadata = { title: { default: "Soporte", template: "%s | Soporte" }, robots: "noindex" };

export default async function SupportLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  const [open] = await getDb().select({ n: sql<number>`count(*)::int` }).from(tickets).where(eq(tickets.status, "open"));
  return (
    <PanelShell
      title="Soporte"
      user={user}
      other={user.role === "admin" ? { href: "/admin", label: "Administración" } : undefined}
      links={[
        { href: "/soporte", label: "Consultas", count: open.n },
        { href: "/soporte/pedidos", label: "Pedidos" },
        { href: "/soporte/clientes", label: "Cuentas" },
      ]}
    >
      {children}
    </PanelShell>
  );
}
