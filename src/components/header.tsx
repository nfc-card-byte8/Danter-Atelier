import { asc, isNotNull } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { getDb } from "@/db";
import { collections } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { readCart } from "@/lib/cart";
import { Icon } from "./icons";
import { MobileMenu } from "./mobile-menu";

export async function Header() {
  const [menu, user, cart] = await Promise.all([
    getDb().select().from(collections).where(isNotNull(collections.menuLabel)).orderBy(asc(collections.position)),
    getUser(),
    readCart(),
  ]);
  const links = [
    ...menu.map((c) => ({ href: `/tienda?coleccion=${c.slug}`, label: c.menuLabel! })),
    { href: "/tienda", label: "Colecciones" },
    { href: "/a-medida", label: "A medida" },
    { href: "/club", label: "Club" },
  ];
  const count = cart.reduce((n, e) => n + e.qty, 0);
  const home = user?.role === "admin" ? "/admin" : user?.role === "support" ? "/soporte" : "/cuenta";
  const icon = "relative grid size-11 place-items-center text-oro hover:text-oro-claro";
  return (
    <header className="relative z-30 border-t-3 border-b border-t-oro bg-noche">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-oro focus:p-3 focus:text-noche">
        Ir al contenido
      </a>
      <div className="contenedor grid h-22 grid-cols-[1fr_auto_1fr] items-center gap-4">
        <div>
          <MobileMenu links={links} />
          <nav aria-label="Principal" className="flex gap-6 text-[.95rem] whitespace-nowrap max-lg:hidden">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="py-2 hover:text-oro-claro">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        <Link href="/" aria-label="Danter Atelier, inicio" className="flex flex-col items-center">
          <Image src="/marca/monograma.png" alt="" width={52} height={49} loading="eager" />
          <span className="font-titulo text-lg leading-none font-semibold whitespace-nowrap text-oro">Danter Atelier</span>
        </Link>
        <div className="-mr-2.5 flex justify-end">
          <Link href="/tienda#buscar" aria-label="Buscar" className={`${icon} max-sm:hidden`}>
            <Icon name="search" />
          </Link>
          <Link href="/cuenta/favoritos" aria-label="Favoritos" className={`${icon} max-sm:hidden`}>
            <Icon name="heart" />
          </Link>
          <Link href="/carrito" aria-label={`Carrito, ${count} ${count === 1 ? "pieza" : "piezas"}`} className={icon}>
            <Icon name="bag" />
            {count > 0 && (
              <span className="absolute top-1 right-0.5 min-w-4.5 bg-oro px-1 text-center text-xs font-bold text-noche">{count}</span>
            )}
          </Link>
          <Link href={user ? home : "/entrar"} aria-label={user ? "Tu cuenta" : "Entrar"} className={icon}>
            <Icon name="user" filled={Boolean(user)} />
          </Link>
        </div>
      </div>
    </header>
  );
}
