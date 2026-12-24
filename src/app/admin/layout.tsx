import { eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { PanelShell } from "@/components/panel-shell";
import { getDb } from "@/db";
import { appointments, orders, proposals } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: { default: "Administración", template: "%s | Administración" }, robots: "noindex" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const db = getDb();
  const n = { n: sql<number>`count(*)::int` };
  const [[paid], [pending], [unread]] = await Promise.all([
    db.select(n).from(orders).where(eq(orders.status, "paid")),
    db.select(n).from(appointments).where(eq(appointments.status, "pending")),
    db.select(n).from(proposals).where(eq(proposals.handled, false)),
  ]);
  return (
    <PanelShell
      title="Administración"
      light
      user={user}
      other={{ href: "/soporte", label: "Soporte" }}
      links={[
        { href: "/admin", label: "Resumen" },
        { href: "/admin/productos", label: "Productos" },
        { href: "/admin/colecciones", label: "Colecciones" },
        { href: "/admin/pedidos", label: "Pedidos", count: paid.n },
        { href: "/admin/citas", label: "Citas", count: pending.n },
        { href: "/admin/club", label: "Club" },
        { href: "/admin/propuestas", label: "Propuestas", count: unread.n },
        { href: "/admin/cuentas", label: "Cuentas" },
        { href: "/admin/ajustes", label: "Ajustes" },
      ]}
    >
      {children}
    </PanelShell>
  );
}
