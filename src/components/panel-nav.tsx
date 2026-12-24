"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function PanelNav({ links, label }: { links: { href: string; label: string; count?: number }[]; label: string }) {
  const path = usePathname();
  // Gana la ruta más larga que coincide, para que la portada del panel no quede siempre marcada.
  const current = links
    .filter((l) => path === l.href || path.startsWith(`${l.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav aria-label={label} className="-mx-5 flex gap-1 overflow-x-auto px-5 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={l.href === current ? "page" : undefined}
          className="flex min-h-11 items-center justify-between gap-3 border-transparent px-3 whitespace-nowrap text-niebla hover:text-marfil aria-[current]:border-oro aria-[current]:text-oro-claro max-lg:border-b-2 lg:border-l-2"
        >
          {l.label}
          {l.count ? <span className="bg-oro px-1.5 text-sm font-bold text-noche">{l.count}</span> : null}
        </Link>
      ))}
    </nav>
  );
}
