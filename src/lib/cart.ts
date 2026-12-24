import "server-only";
import { and, eq, inArray, isNotNull } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";
import { z } from "zod";
import { getDb } from "@/db";
import { products } from "@/db/schema";
import { getSettings } from "./settings";

const COOKIE = "carrito";
export const MAX_QUANTITY = 10;

const schema = z
  .array(z.object({ id: z.uuid(), size: z.string().max(40), qty: z.number().int().min(1).max(MAX_QUANTITY) }))
  .max(30);
export type CartEntry = z.infer<typeof schema>[number];

export async function readCart(): Promise<CartEntry[]> {
  try {
    return schema.parse(JSON.parse((await cookies()).get(COOKIE)?.value ?? "[]"));
  } catch {
    return [];
  }
}

export async function writeCart(entries: CartEntry[]) {
  const jar = await cookies();
  if (entries.length === 0) return void jar.delete(COOKIE);
  jar.set(COOKIE, JSON.stringify(entries), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 86_400,
  });
}

/** Cruza el carrito con la base de datos: precio, tallas y unidades mandan siempre desde allí. */
export const loadCart = cache(async () => {
  const entries = await readCart();
  const rows = entries.length
    ? await getDb()
        .select()
        .from(products)
        .where(
          and(
            inArray(products.id, entries.map((e) => e.id)),
            eq(products.published, true),
            isNotNull(products.priceCents),
          ),
        )
    : [];
  const byId = new Map(rows.map((p) => [p.id, p]));
  const wanted = new Map<string, number>();
  for (const e of entries) wanted.set(e.id, (wanted.get(e.id) ?? 0) + e.qty);

  const lines = entries.flatMap((entry) => {
    const product = byId.get(entry.id);
    if (!product || product.priceCents === null) return [];
    if (product.sizes.length ? !product.sizes.includes(entry.size) : entry.size !== "") return [];
    const short = product.stock !== null && (wanted.get(entry.id) ?? 0) > product.stock;
    return [{ product, priceCents: product.priceCents, size: entry.size, qty: entry.qty, short }];
  });
  const subtotalCents = lines.reduce((sum, l) => sum + l.priceCents * l.qty, 0);
  const settings = await getSettings();
  const freeFrom = settings.freeShippingFromCents ? Number(settings.freeShippingFromCents) : null;
  const shippingCents =
    lines.length === 0 || (freeFrom !== null && subtotalCents >= freeFrom)
      ? 0
      : Number(settings.shippingCents);
  return {
    lines,
    dropped: entries.length - lines.length,
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
  };
});
export type Cart = Awaited<ReturnType<typeof loadCart>>;
