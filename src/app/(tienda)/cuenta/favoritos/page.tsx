import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { Empty, PageTitle } from "@/components/ui";
import { getDb } from "@/db";
import { favorites, products } from "@/db/schema";
import { requireUser } from "@/lib/auth";

export default async function Favorites() {
  const user = await requireUser("/cuenta/favoritos");
  const list = await getDb()
    .select({ product: products })
    .from(favorites)
    .innerJoin(products, eq(products.id, favorites.productId))
    .where(and(eq(favorites.userId, user.id), eq(products.published, true)));
  return (
    <>
      <PageTitle>Favoritos</PageTitle>
      {list.length === 0 ? (
        <Empty><p>Guarda aquí las piezas que te gusten desde su ficha.</p><Link href="/tienda" className="boton">Ver colecciones</Link></Empty>
      ) : (
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">{list.map(({ product }) => <ProductCard key={product.id} product={product} />)}</div>
      )}
    </>
  );
}
