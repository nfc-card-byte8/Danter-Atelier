import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { checkout, setQuantity } from "@/app/actions/shop";
import { ActionForm } from "@/components/action-form";
import { TestModeNote } from "@/components/test-mode-note";
import { Empty, Notice, PageTitle } from "@/components/ui";
import { getUser } from "@/lib/auth";
import { loadCart, MAX_QUANTITY } from "@/lib/cart";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Carrito" };

export default async function CartPage() {
  const [cart, user] = await Promise.all([loadCart(), getUser()]);
  if (cart.lines.length === 0)
    return (
      <div className="contenedor grid gap-8 pt-12">
        <PageTitle>Carrito</PageTitle>
        <Empty>
          <p>{cart.dropped ? "Las piezas que tenías ya no están a la venta." : "Todavía no has añadido ninguna pieza."}</p>
          <Link href="/tienda" className="boton boton-oro">Ver colecciones</Link>
        </Empty>
      </div>
    );
  const short = cart.lines.some((l) => l.short);
  return (
    <div className="contenedor pt-12">
      <PageTitle>Carrito</PageTitle>
      {cart.dropped > 0 && <div className="mt-6"><Notice tone="wait">Hemos quitado piezas que ya no están a la venta.</Notice></div>}
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_22rem] lg:gap-16">
        <ul>
          {cart.lines.map((l) => (
            <li key={l.product.id + l.size} className="grid grid-cols-[5.5rem_1fr] gap-5 border-b py-6">
              <div className="relative aspect-3/4 bg-noche-2">
                {l.product.images[0] && <Image src={l.product.images[0]} alt="" fill sizes="88px" className="object-cover object-top" />}
              </div>
              <div className="flex flex-wrap justify-between gap-x-6 gap-y-3">
                <div>
                  <h2 className="text-2xl leading-tight"><Link href={`/tienda/${l.product.slug}`} className="hover:text-oro-claro">{l.product.name}</Link></h2>
                  <p className="mt-1 text-niebla">{l.size && `Talla ${l.size}`}</p>
                  {l.short && <p className="mt-1 text-granate">{l.product.stock ? `Solo quedan ${l.product.stock}.` : "Agotada. Quítala para continuar."}</p>}
                </div>
                <p className="text-oro">{formatPrice(l.priceCents * l.qty)}</p>
                <div className="flex w-full items-center gap-4">
                  <div className="flex items-center border">
                    <Quantity line={l} qty={l.qty - 1} label={`Quitar una unidad de ${l.product.name}`}>−</Quantity>
                    <span className="min-w-8 text-center">{l.qty}</span>
                    <Quantity line={l} qty={l.qty + 1} label={`Añadir una unidad de ${l.product.name}`} disabled={l.qty >= MAX_QUANTITY || (l.product.stock !== null && l.qty >= l.product.stock)}>+</Quantity>
                  </div>
                  <form action={setQuantity}>
                    <Hidden line={l} qty={0} />
                    <button className="enlace min-h-11">Quitar</button>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <section aria-label="Resumen" className="panel grid h-fit gap-3">
          <Row label="Subtotal" value={formatPrice(cart.subtotalCents)} />
          <Row label="Envío" value={cart.shippingCents ? formatPrice(cart.shippingCents) : "Gratis"} />
          <div className="border-t pt-3 text-xl"><Row label="Total" value={formatPrice(cart.totalCents)} /></div>
          <p className="ayuda">IVA incluido. Pagas en la página segura de Stripe.</p>
          <TestModeNote />
          {short ? (
            <p className="text-granate">Ajusta las unidades para poder pagar.</p>
          ) : user ? (
            <ActionForm action={checkout} submit="Pagar" pendingLabel="Abriendo el pago…" buttonClass="boton boton-oro w-full" className="mt-2" />
          ) : (
            <Link href="/entrar?volver=/carrito" className="boton boton-oro mt-2">Entrar para pagar</Link>
          )}
        </section>
      </div>
    </div>
  );
}

type Line = Awaited<ReturnType<typeof loadCart>>["lines"][number];

function Hidden({ line, qty }: { line: Line; qty: number }) {
  return (
    <>
      <input type="hidden" name="id" value={line.product.id} />
      <input type="hidden" name="size" value={line.size} />
      <input type="hidden" name="qty" value={qty} />
    </>
  );
}

function Quantity({ line, qty, label, disabled, children }: { line: Line; qty: number; label: string; disabled?: boolean; children: React.ReactNode }) {
  return (
    <form action={setQuantity}>
      <Hidden line={line} qty={qty} />
      <button aria-label={label} disabled={disabled} className="size-11 text-xl hover:text-oro-claro disabled:opacity-35">{children}</button>
    </form>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return <p className="flex justify-between gap-4"><span>{label}</span><span>{value}</span></p>;
}
