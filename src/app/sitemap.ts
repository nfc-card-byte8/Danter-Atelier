import { eq } from "drizzle-orm";
import type { MetadataRoute } from "next";
import { getDb } from "@/db";
import { products } from "@/db/schema";
import { siteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pieces = await getDb().select({ slug: products.slug }).from(products).where(eq(products.published, true));
  return ["", "/tienda", "/a-medida", "/club", "/colabora", ...pieces.map((p) => `/tienda/${p.slug}`)].map((path) => ({
    url: siteUrl() + path,
  }));
}
