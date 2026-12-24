import { asc, desc, eq } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { getDb } from "@/db";
import { products } from "@/db/schema";
import { formatPrice } from "@/lib/format";
import { SUBSCRIPTION_CENTS } from "@/lib/settings-defaults";

export default async function Home() {
  const pieces = await getDb()
    .select()
    .from(products)
    .where(eq(products.published, true))
    .orderBy(desc(products.featured), asc(products.position))
    .limit(6);
  return (
    <>
      <section className="relative overflow-hidden border-b">
        <div className="absolute inset-y-0 right-0 w-full md:w-[62%]">
          <Image
            src="/marca/portada.jpg"
            alt="Mono Celeste Barroco en el taller de Danter Atelier"
            fill
            preload
            sizes="(width >= 48rem) 62vw, 100vw"
            className="object-cover object-[50%_14%]"
          />
          <div className="absolute inset-0 bg-linear-to-t from-noche via-noche/60 to-transparent md:bg-linear-to-r md:via-noche/35 md:via-30%" />
        </div>
        <div className="contenedor relative flex min-h-[34rem] flex-col items-start justify-end pt-72 pb-12 md:min-h-[38rem] md:justify-center md:py-20">
          <h1 className="leading-[.86] uppercase">
            <span className="block text-[clamp(3.6rem,8.4vw,7rem)] text-oro">Danter<br />Atelier</span>
            <span className="mt-4 block text-[clamp(1.7rem,3.2vw,2.6rem)] leading-none font-medium">Alta Costura</span>
          </h1>
          <p className="mt-5 max-w-sm text-lg">Prendas de autor con bordado artesanal y sastrería mediterránea, desde Málaga.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/tienda" className="boton boton-oro">Ver colecciones</Link>
            <Link href="/a-medida" className="boton bg-noche/70">Pedir cita a medida</Link>
          </div>
        </div>
      </section>

      <section className="contenedor pt-16">
        <h2 className="titulo-seccion uppercase">Colecciones</h2>
        <div className="mt-8 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {pieces.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
        <p className="mt-10"><Link href="/tienda" className="enlace">Ver todas las piezas</Link></p>
      </section>

      <section className="mt-24 bg-noche-2">
        <div className="cinta" aria-hidden />
        <div className="contenedor grid items-center gap-10 py-14 md:grid-cols-2 md:gap-16">
          <div className="relative aspect-4/5 md:order-2">
            <Image src="/catalogo/da-07.jpg" alt="Conjunto Brisa de Atelier junto a la mesa de costura" fill sizes="(width >= 48rem) 36rem, 100vw" className="object-cover" />
          </div>
          <div>
            <h2 className="text-5xl text-oro">Tu prenda, a tu medida</h2>
            <p className="mt-5 max-w-md text-lg text-niebla">
              Reserva una cita en el atelier. Tomamos tus medidas, elegimos contigo tejido y bordado, y te damos presupuesto.
            </p>
            <Link href="/a-medida" className="boton boton-oro mt-8">Elegir día y hora</Link>
          </div>
        </div>
      </section>

      <section className="contenedor grid gap-12 pt-24 md:grid-cols-2">
        <div className="border-t pt-6">
          <h2 className="text-3xl text-oro">Club Danter</h2>
          <p className="mt-3 max-w-md text-niebla">
            Catálogos, noticias y eventos del atelier por {formatPrice(SUBSCRIPTION_CENTS)} al mes. Cancela cuando quieras.
          </p>
          <Link href="/club" className="boton mt-6">Conocer el Club</Link>
        </div>
        <div className="border-t pt-6">
          <h2 className="text-3xl text-oro">Crea con nosotros</h2>
          <p className="mt-3 max-w-md text-niebla">
            ¿Tienes una colaboración, un patrocinio o una donación en mente? Cuéntanos tu idea.
          </p>
          <Link href="/colabora" className="boton mt-6">Enviar propuesta</Link>
        </div>
      </section>
    </>
  );
}
