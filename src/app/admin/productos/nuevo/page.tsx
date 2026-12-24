import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import { ProductForm } from "@/components/product-form";
import { PageTitle } from "@/components/ui";
import { getDb } from "@/db";
import { collections } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Añadir producto" };

export default async function NewProduct() {
  await requireAdmin();
  const options = await getDb().select().from(collections).orderBy(asc(collections.position));
  return (
    <>
      <PageTitle>Añadir producto</PageTitle>
      <ProductForm options={options} />
    </>
  );
}
