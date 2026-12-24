import { desc } from "drizzle-orm";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { subscribe } from "@/app/actions/shop";
import { ActionForm } from "@/components/action-form";
import { TestModeNote } from "@/components/test-mode-note";
import { Notice } from "@/components/ui";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { getUser, isMember } from "@/lib/auth";
import { formatDate, formatDay, formatPrice, postKindLabel } from "@/lib/format";
import { SUBSCRIPTION_CENTS } from "@/lib/settings-defaults";

export const metadata: Metadata = { title: "Club Danter" };

export default async function Club({ searchParams }: PageProps<"/club">) {
  const [{ bienvenida }, user, list] = await Promise.all([
    searchParams,
    getUser(),
    getDb().select().from(posts).orderBy(desc(posts.createdAt)).limit(50),
  ]);
  const open = isMember(user) || user?.role === "admin";
  return (
    <div className="contenedor pt-12">
      {bienvenida && isMember(user) && <div className="mb-8"><Notice>Ya formas parte del Club. Aquí tienes todo lo publicado.</Notice></div>}
      <div className="grid gap-10 md:grid-cols-[1.2fr_1fr] md:gap-16">
        <div>
          <h1 className="text-5xl text-oro">Club Danter</h1>
          <p className="mt-4 max-w-xl text-lg">
            Los catálogos, las noticias y los eventos del atelier, para quien quiere seguirlo de cerca.
          </p>
        </div>
        <div className="panel grid content-start gap-4">
          {isMember(user) ? (
            <>
              <p className="text-lg">Tu suscripción está activa.</p>
              <Link href="/cuenta/suscripcion" className="boton justify-self-start">Gestionar suscripción</Link>
            </>
          ) : (
            <>
              <p className="font-titulo text-4xl text-oro">{formatPrice(SUBSCRIPTION_CENTS)} <span className="text-xl text-marfil">al mes</span></p>
              <p className="text-niebla">Se renueva cada mes. Cancela cuando quieras desde tu cuenta.</p>
              <TestModeNote />
              {user ? (
                <ActionForm action={subscribe} submit="Suscribirme" pendingLabel="Abriendo el pago…" />
              ) : (
                <Link href="/entrar?volver=/club" className="boton boton-oro justify-self-start">Entrar para suscribirme</Link>
              )}
            </>
          )}
        </div>
      </div>

      {list.length > 0 && (
        <section className="mt-16">
          <h2 className="titulo-seccion">Publicado en el Club</h2>
          <ul>
            {list.map((p) => (
              <li key={p.id} className="grid gap-6 border-b py-8 md:grid-cols-[14rem_1fr]">
                <div className="text-niebla">
                  <p className="text-oro-claro">{postKindLabel[p.kind]}</p>
                  <p>{p.eventDay ? <span className="inline-block first-letter:uppercase">{formatDay(p.eventDay)}</span> : formatDate(p.createdAt)}</p>
                </div>
                <div>
                  <h3 className="text-3xl leading-tight">{p.title}</h3>
                  {open ? (
                    <div className="mt-4 grid max-w-2xl gap-5">
                      {p.image && <Image src={p.image} alt="" width={900} height={1200} sizes="42rem" className="h-auto w-full" />}
                      <p className="leading-relaxed whitespace-pre-line">{p.body}</p>
                      {p.link && <a href={p.link} target="_blank" rel="noopener noreferrer" className="boton justify-self-start">Abrir enlace</a>}
                    </div>
                  ) : (
                    <p className="mt-2 text-niebla">Contenido para suscriptores.</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
