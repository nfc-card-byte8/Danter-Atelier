import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { PanelNav } from "@/components/panel-nav";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Tu cuenta", robots: "noindex" };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="contenedor grid gap-8 pt-10 lg:grid-cols-[13rem_1fr] lg:gap-14">
      <aside className="min-w-0">
        <PanelNav
          label="Tu cuenta"
          links={[
            { href: "/cuenta", label: "Resumen" },
            { href: "/cuenta/pedidos", label: "Pedidos" },
            { href: "/cuenta/citas", label: "Citas" },
            { href: "/cuenta/favoritos", label: "Favoritos" },
            { href: "/cuenta/suscripcion", label: "Suscripción" },
            { href: "/cuenta/soporte", label: "Ayuda" },
            { href: "/cuenta/datos", label: "Mis datos" },
          ]}
        />
        <div className="mt-2 flex flex-wrap gap-x-5 lg:mt-6 lg:grid lg:px-3.5">
          {user.role !== "customer" && (
            <Link href={user.role === "admin" ? "/admin" : "/soporte"} className="enlace py-2">Panel de {user.role === "admin" ? "administración" : "soporte"}</Link>
          )}
          <form action={signOut}><button className="enlace py-2">Cerrar sesión</button></form>
        </div>
      </aside>
      <div className="grid min-w-0 content-start gap-8">{children}</div>
    </div>
  );
}
