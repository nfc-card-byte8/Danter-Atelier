import Image from "next/image";
import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import type { User } from "@/lib/auth";
import { PanelNav } from "./panel-nav";

export function PanelShell({
  title,
  user,
  links,
  other,
  light,
  children,
}: {
  title: string;
  user: User;
  links: { href: string; label: string; count?: number }[];
  other?: { href: string; label: string };
  light?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`min-h-screen ${light ? "tema-claro" : ""}`}>
      <header className="border-t-3 border-b border-t-[#d1ad3b]">
        <div className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3">
          <Link href="/" className="flex items-center gap-3 font-titulo text-xl text-oro">
            <Image src="/marca/monograma.png" alt="" width={38} height={36} />
            {title}
          </Link>
          <div className="flex flex-wrap items-center gap-x-5 text-sm">
            <span className="text-niebla max-sm:hidden">{user.name}</span>
            {other && <Link href={other.href} className="enlace py-2">{other.label}</Link>}
            <Link href="/" className="enlace py-2">Ver tienda</Link>
            <form action={signOut}><button className="enlace py-2">Salir</button></form>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-[90rem] gap-6 px-5 py-8 lg:grid-cols-[13rem_1fr] lg:gap-12">
        <aside className="min-w-0"><PanelNav label={title} links={links} /></aside>
        <main className="grid min-w-0 content-start gap-8">{children}</main>
      </div>
    </div>
  );
}
