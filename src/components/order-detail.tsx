import Image from "next/image";
import type { orderItems, orders } from "@/db/schema";
import { formatPrice } from "@/lib/format";

export function OrderDetail({ order, items }: { order: typeof orders.$inferSelect; items: (typeof orderItems.$inferSelect)[] }) {
  return (
    <div className="grid gap-8 md:grid-cols-[1.5fr_1fr]">
      <div>
        <ul>
          {items.map((i) => (
            <li key={i.id} className="grid grid-cols-[4rem_1fr_auto] gap-4 border-b py-4">
              <div className="relative aspect-3/4 bg-noche-2">
                {i.image && <Image src={i.image} alt="" fill sizes="64px" className="object-cover object-top" />}
              </div>
              <div>
                <p className="font-titulo text-xl leading-tight">{i.name}</p>
                <p className="text-niebla">{[i.ref, i.size && `talla ${i.size}`, i.quantity > 1 && `${i.quantity} unidades`].filter(Boolean).join(", ")}</p>
              </div>
              <p>{formatPrice(i.priceCents * i.quantity)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-4 grid grid-cols-[1fr_auto] gap-y-1">
          <dt className="text-niebla">Envío</dt><dd>{order.shippingCents ? formatPrice(order.shippingCents) : "Gratis"}</dd>
          <dt className="text-lg">Total</dt><dd className="text-lg text-oro">{formatPrice(order.totalCents)}</dd>
        </dl>
      </div>
      <div className="panel grid h-fit gap-5">
        <div>
          <h2 className="text-xl">Dirección de envío</h2>
          <p className="mt-1 whitespace-pre-line text-niebla">
            {order.shippingAddress ? [order.shippingName, order.shippingAddress, order.shippingPhone].filter(Boolean).join("\n") : "Se indica al pagar."}
          </p>
        </div>
        {order.tracking && (
          <div>
            <h2 className="text-xl">Seguimiento</h2>
            {/^https?:\/\/\S+$/.test(order.tracking) ? (
              <a href={order.tracking} target="_blank" rel="noopener noreferrer" className="enlace break-all">{order.tracking}</a>
            ) : (
              <p className="break-words text-niebla">{order.tracking}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
