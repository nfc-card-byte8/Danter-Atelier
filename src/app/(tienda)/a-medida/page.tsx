import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { getDb } from "@/db";
import { products } from "@/db/schema";
import { BookingForm } from "@/components/booking-form";
import { getUser } from "@/lib/auth";
import { freeSlots } from "@/lib/booking";
import { getSettings } from "@/lib/settings";
import { addDays, madridMoment } from "@/lib/slots";

export const metadata: Metadata = { title: "Cita a medida" };

export default async function Bespoke({ searchParams }: PageProps<"/a-medida">) {
  const { pieza } = await searchParams;
  const settings = await getSettings();
  const today = madridMoment(new Date()).day;
  const [user, slots, pieces] = await Promise.all([
    getUser(),
    freeSlots(today, addDays(today, Number(settings.bookingDaysAhead))),
    getDb()
      .select({ id: products.id, name: products.name, slug: products.slug })
      .from(products)
      .where(eq(products.published, true))
      .orderBy(asc(products.position)),
  ]);
  const selected = pieces.find((p) => p.slug === pieza);
  return (
    <div className="contenedor pt-12">
      <div className="max-w-2xl">
        <h1 className="text-5xl text-oro">Tu prenda, a tu medida</h1>
        <p className="mt-4 text-lg text-niebla">
          Elige día y hora para venir al atelier. La cita dura {settings.slotMinutes} minutos y te la confirmamos nosotros.
        </p>
      </div>
      <div className="cinta mt-8" aria-hidden />
      <BookingForm
        slots={slots}
        today={today}
        pieces={pieces}
        selectedPiece={selected?.id ?? ""}
        phone={user?.phone ?? ""}
        loginHref={user ? null : `/entrar?volver=${encodeURIComponent(selected ? `/a-medida?pieza=${selected.slug}` : "/a-medida")}`}
      />
    </div>
  );
}
