"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "./icons";

export function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <button
        className="-ml-2 grid size-11 place-items-center text-oro"
        aria-expanded={open}
        aria-controls="menu-movil"
        aria-label={open ? "Cerrar menú" : "Abrir menú"}
        onClick={() => setOpen(!open)}
      >
        <Icon name={open ? "close" : "menu"} />
      </button>
      {open && (
        <nav
          id="menu-movil"
          aria-label="Principal"
          className="absolute inset-x-0 top-full z-40 border-b bg-noche px-5 py-4 shadow-2xl"
        >
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block py-3 font-titulo text-2xl hover:text-oro-claro"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
