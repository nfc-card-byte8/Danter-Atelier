import Image from "next/image";
import Link from "next/link";
import type { products } from "@/db/schema";
import { formatPrice } from "@/lib/format";

export function ProductCard({ product, eager }: { product: typeof products.$inferSelect; eager?: boolean }) {
  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-4/5 overflow-hidden bg-noche-2">
        {product.images[0] && (
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            sizes="(width >= 64rem) 25rem, (width >= 40rem) 50vw, 100vw"
            className="object-cover object-top"
            loading={eager ? "eager" : "lazy"}
          />
        )}
        {product.stock === 0 && <span className="absolute top-3 left-3 bg-noche px-3 py-1 text-sm">Agotada</span>}
      </div>
      <h3 className="mt-3 text-2xl leading-tight">
        <Link href={`/tienda/${product.slug}`} className="after:absolute after:inset-0">
          {product.name}
        </Link>
      </h3>
      <p className="mt-1 mb-4 text-oro">
        {product.priceCents === null ? "Precio a consultar" : formatPrice(product.priceCents)}
      </p>
      <span className="boton mt-auto group-hover:bg-oro/15" aria-hidden>
        Ver pieza
      </span>
    </article>
  );
}
