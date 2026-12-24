import { asc, eq, ilike, or } from "drizzle-orm";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Empty, Notice, PageTitle } from "@/components/ui";
import { getDb } from "@/db";
import { collections, products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Productos" };

export default async function Products({ searchParams }: PageProps<"/admin/productos">) {
  await requireAdmin();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const list = await getDb()
    .select({ p: products, collection: collections.name })
    .from(products)
    .leftJoin(collections, eq(collections.slug, products.collectionSlug))
    .where(q ? or(ilike(products.name, like), ilike(products.ref, like), ilike(products.description, like), ilike(collections.name, like)) : undefined)
    .orderBy(asc(products.position), asc(products.name));
  return (
    <>
      <PageTitle aside={<Link href="/admin/productos/nuevo" className="boton boton-oro">Añadir producto</Link>}>Productos</PageTitle>
      {params.creado && <Notice>Producto creado.</Notice>}
      {params.eliminado && <Notice>Producto eliminado.</Notice>}
      <form role="search" className="flex max-w-lg gap-2">
        <input type="search" name="q" defaultValue={q} aria-label="Buscar productos" placeholder="Nombre, referencia o colección" className="entrada" />
        <button className="boton">Buscar</button>
      </form>
      {list.length === 0 ? (
        <Empty><p>{q ? `Ningún producto coincide con «${q}».` : "Aún no hay productos."}</p></Empty>
      ) : (
        <ul>
          {list.map(({ p, collection }) => (
            <li key={p.id} className="relative grid grid-cols-[3.5rem_1fr] items-center gap-x-5 gap-y-1 border-b py-3 hover:bg-noche-2 md:grid-cols-[3.5rem_1.6fr_1.2fr_9rem_8rem]">
              <div className="relative row-span-3 aspect-3/4 bg-noche-2 md:row-span-1">
                {p.images[0] && <Image src={p.images[0]} alt="" fill sizes="56px" className="object-cover object-top" />}
              </div>
              <div>
                <Link href={`/admin/productos/${p.id}`} className="font-titulo text-xl leading-tight after:absolute after:inset-0">{p.name}</Link>
                <p className="text-sm text-niebla">{p.ref}{!p.published && ", oculto"}</p>
              </div>
              <p className="text-niebla">{collection ?? "Sin colección"}</p>
              <p className={p.priceCents === null ? "text-oro-claro" : ""}>{p.priceCents === null ? "Sin precio" : formatPrice(p.priceCents)}</p>
              <p className="text-niebla max-md:hidden">{p.stock === null ? "Por encargo" : p.stock === 0 ? "Agotado" : `${p.stock} en stock`}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
