import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { addToCart, toggleFavorite } from "@/app/actions/shop";
import { ActionForm } from "@/components/action-form";
import { Gallery } from "@/components/gallery";
import { Icon } from "@/components/icons";
import { getDb } from "@/db";
import { collections, favorites, products } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { formatPrice } from "@/lib/format";
import { getSettings, whatsappLink } from "@/lib/settings";
import { siteUrl } from "@/lib/site-url";

const getProduct = cache(async (slug: string) => {
  const [row] = await getDb()
    .select({ product: products, collection: collections })
    .from(products)
    .leftJoin(collections, eq(collections.slug, products.collectionSlug))
    .where(and(eq(products.slug, slug), eq(products.published, true)));
  return row;
});

export async function generateMetadata({ params }: PageProps<"/tienda/[slug]">): Promise<Metadata> {
  const row = await getProduct((await params).slug);
  if (!row) return {};
  const { name, description, images } = row.product;
  return { title: name, description: description.slice(0, 160), openGraph: { images: images.slice(0, 1) } };
}

export default async function ProductPage({ params }: PageProps<"/tienda/[slug]">) {
  const row = await getProduct((await params).slug);
  if (!row) notFound();
  const { product, collection } = row;
  const [user, settings] = await Promise.all([getUser(), getSettings()]);
  const path = `/tienda/${product.slug}`;
  const [favorite] = user
    ? await getDb().select().from(favorites).where(and(eq(favorites.userId, user.id), eq(favorites.productId, product.id)))
    : [];
  const chat = whatsappLink(settings, `Hola, me interesa «${product.name}» (${product.ref}): ${siteUrl()}${path}`);
  const soldOut = product.stock === 0;

  return (
    <div className="contenedor grid gap-10 pt-10 md:grid-cols-[1.1fr_1fr] lg:gap-16">
      <Gallery images={product.images} name={product.name} />
      <div className="md:pt-4">
        {collection && (
          <Link href={`/tienda?coleccion=${collection.slug}`} className="enlace">{collection.name}</Link>
        )}
        <h1 className="mt-3 text-5xl leading-none">{product.name}</h1>
        <p className="mt-4 text-2xl text-oro">
          {product.priceCents === null ? "Precio a consultar" : formatPrice(product.priceCents)}
          {product.priceCents !== null && <span className="ml-2 text-sm text-niebla">IVA incluido</span>}
        </p>
        <p className="mt-6 max-w-prose leading-relaxed whitespace-pre-line">{product.description}</p>
        <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-niebla">
          <dt>Referencia</dt><dd className="text-marfil">{product.ref}</dd>
          {product.use && <><dt>Para</dt><dd className="text-marfil">{product.use}</dd></>}
          {product.stock !== null && product.stock > 0 && product.stock <= 3 && (
            <><dt>Quedan</dt><dd className="text-marfil">{product.stock} {product.stock === 1 ? "unidad" : "unidades"}</dd></>
          )}
        </dl>

        <div className="mt-8 grid gap-4 border-t pt-8">
          {product.priceCents === null ? (
            <p className="text-niebla">Esta pieza se presupuesta contigo. Pide una cita o escríbenos por WhatsApp.</p>
          ) : soldOut ? (
            <p className="text-niebla">Esta pieza está agotada. Podemos hacerte una a medida.</p>
          ) : (
            <ActionForm action={addToCart} submit="Añadir al carrito" pendingLabel="Añadiendo…">
              <input type="hidden" name="productId" value={product.id} />
              {product.sizes.length > 0 && (
                <fieldset>
                  <legend className="mb-2">Talla</legend>
                  <div className="flex flex-wrap gap-2">
                    {product.sizes.map((size) => (
                      <label key={size} className="grid min-h-11 min-w-12 place-items-center border border-niebla/45 px-3 hover:border-marfil has-checked:border-oro has-checked:bg-oro has-checked:font-bold has-checked:text-noche has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-oro-claro">
                        <input type="radio" name="size" value={size} className="sr-only" />
                        {size}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
            </ActionForm>
          )}
          <div className="flex flex-wrap gap-3">
            <Link href={`/a-medida?pieza=${product.slug}`} className="boton">Pedirla a medida</Link>
            {chat && <a href={chat} target="_blank" rel="noopener noreferrer" className="boton">Preguntar por WhatsApp</a>}
            <form action={toggleFavorite}>
              <input type="hidden" name="productId" value={product.id} />
              <input type="hidden" name="path" value={path} />
              <button className="boton"><Icon name="heart" size={20} filled={Boolean(favorite)} />{favorite ? "En favoritos" : "Guardar"}</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
