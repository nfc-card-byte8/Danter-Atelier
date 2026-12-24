import { and, asc, eq, ilike, or, type SQL } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { Empty, PageTitle } from "@/components/ui";
import { getDb } from "@/db";
import { collections, products } from "@/db/schema";

export const metadata: Metadata = { title: "Colecciones" };

export default async function Shop({ searchParams }: PageProps<"/tienda">) {
  const params = await searchParams;
  const slug = typeof params.coleccion === "string" ? params.coleccion : "";
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const db = getDb();
  const filters: (SQL | undefined)[] = [eq(products.published, true)];
  if (slug) filters.push(eq(products.collectionSlug, slug));
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
    filters.push(or(ilike(products.name, like), ilike(products.description, like), ilike(products.ref, like), ilike(products.use, like)));
  }
  const [all, pieces] = await Promise.all([
    db.select().from(collections).orderBy(asc(collections.position)),
    db.select().from(products).where(and(...filters)).orderBy(asc(products.position), asc(products.name)),
  ]);
  const current = all.find((c) => c.slug === slug);
  const chip = "border px-4 py-2 hover:text-oro-claro aria-[current]:border-oro aria-[current]:bg-oro aria-[current]:text-noche";
  return (
    <div className="contenedor pt-12">
      <PageTitle
        aside={
          <form id="buscar" className="flex w-full gap-2 sm:w-auto" role="search">
            <input type="search" name="q" defaultValue={q} aria-label="Buscar piezas" placeholder="Buscar piezas" className="entrada min-w-0 sm:w-64" />
            <button className="boton">Buscar</button>
          </form>
        }
      >
        {current?.name ?? "Todas las piezas"}
      </PageTitle>
      <nav aria-label="Colecciones" className="mt-6 flex flex-wrap gap-2">
        <Link href="/tienda" className={chip} aria-current={!slug ? "page" : undefined}>Todas</Link>
        {all.map((c) => (
          <Link key={c.slug} href={`/tienda?coleccion=${c.slug}`} className={chip} aria-current={c.slug === slug ? "page" : undefined}>
            {c.menuLabel ?? c.name}
          </Link>
        ))}
      </nav>
      {pieces.length ? (
        <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {pieces.map((p, i) => <ProductCard key={p.id} product={p} eager={i < 3} />)}
        </div>
      ) : (
        <div className="mt-10">
          <Empty>
            <p>{q ? `No hay piezas que coincidan con «${q}».` : "Esta colección aún no tiene piezas."}</p>
            <Link href="/tienda" className="boton">Ver todas las piezas</Link>
          </Empty>
        </div>
      )}
    </div>
  );
}
