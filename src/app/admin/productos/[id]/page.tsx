import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { deleteProduct } from "@/app/actions/admin";
import { ConfirmButton } from "@/components/confirm-button";
import { ProductForm } from "@/components/product-form";
import { PageTitle } from "@/components/ui";
import { getDb } from "@/db";
import { collections, products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Editar producto" };

export default async function EditProduct({ params }: PageProps<"/admin/productos/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const db = getDb();
  const [[product], options] = await Promise.all([
    db.select().from(products).where(eq(products.id, id)),
    db.select().from(collections).orderBy(asc(collections.position)),
  ]);
  if (!product) notFound();
  return (
    <>
      <PageTitle aside={product.published && <Link href={`/tienda/${product.slug}`} className="enlace">Ver en la tienda</Link>}>{product.name}</PageTitle>
      <ProductForm product={product} options={options} />
      <ConfirmButton action={deleteProduct} fields={{ id }} label="Eliminar producto" question="Se borra de la tienda para siempre. Los pedidos anteriores se conservan." confirm="Sí, eliminar" />
    </>
  );
}
