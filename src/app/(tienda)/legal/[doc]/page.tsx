import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatPrice } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { SUBSCRIPTION_CENTS, type Settings } from "@/lib/settings-defaults";

type Doc = { title: string; sections: (s: Settings, contact: string) => [string, string][] };

const docs: Record<string, Doc> = {
  aviso: {
    title: "Aviso legal",
    sections: (s, contact) => [
      ["Titular de la web", [s.legalName || "Danter Atelier", s.taxId && `NIF: ${s.taxId}`, s.address, s.contactEmail].filter(Boolean).join("\n")],
      ["Uso de la web", "Esta web muestra y vende las prendas de Danter Atelier y permite pedir citas a medida."],
      ["Propiedad intelectual", "Los diseños, las fotografías, los textos y el logotipo pertenecen a Danter Atelier o se usan con permiso. No se pueden reproducir sin autorización."],
      ["Contacto", contact],
    ],
  },
  privacidad: {
    title: "Privacidad y cookies",
    sections: (s, contact) => [
      ["Responsable", s.legalName || "Danter Atelier"],
      ["Qué datos usamos y para qué", "Tu nombre, correo, teléfono, dirección, pedidos, citas y mensajes. Los usamos para gestionar tu cuenta, tus compras, tus citas, tu suscripción y tus consultas. La base legal es el contrato que tienes con nosotros, tu consentimiento cuando nos escribes y nuestras obligaciones fiscales."],
      ["Quién más los trata", "Stripe procesa los pagos: los datos de tu tarjeta nunca pasan por nosotros. Vercel aloja la web y Neon la base de datos. Si activamos los avisos por correo, los envía Resend. Cuando escribes por WhatsApp, se aplica también la política de WhatsApp."],
      ["Cuánto tiempo los guardamos", "Mientras tengas cuenta y, después, el tiempo que exige la ley para pedidos y facturas."],
      ["Tus derechos", `Puedes pedir acceso, corrección, borrado, limitación, portabilidad u oposición. ${contact} También puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).`],
      ["Cookies", "Solo usamos dos cookies necesarias para que la tienda funcione: una mantiene tu sesión y otra recuerda tu carrito. No usamos cookies de publicidad ni de análisis."],
    ],
  },
  condiciones: {
    title: "Compras y devoluciones",
    sections: (s, contact) => [
      ["Precios y pago", "Los precios están en euros e incluyen el IVA. Pagas con Stripe en una página segura y el pedido queda confirmado cuando se completa el pago."],
      ["Envío", `${Number(s.shippingCents) ? `El envío cuesta ${formatPrice(Number(s.shippingCents))}.` : "El envío es gratuito."}${s.freeShippingFromCents && Number(s.shippingCents) ? ` Es gratis a partir de ${formatPrice(Number(s.freeShippingFromCents))}.` : ""} Puedes seguir tu pedido desde tu cuenta.`],
      ["Devoluciones", `Tienes 14 días naturales desde que recibes la prenda para devolverla sin dar motivos, sin usar y en buen estado. ${contact} Te devolvemos el importe por el mismo medio de pago en un máximo de 14 días.`],
      ["Prendas a medida", "Las prendas hechas según tus medidas o personalizadas no admiten devolución por desistimiento, como prevé el artículo 103 de la Ley General para la Defensa de los Consumidores y Usuarios. Si tienen un defecto, lo resolvemos."],
      ["Garantía", "Todas las prendas tienen la garantía legal de tres años."],
      ["Club Danter", `La suscripción cuesta ${formatPrice(SUBSCRIPTION_CENTS)} al mes y se renueva cada mes. Puedes cancelarla cuando quieras desde tu cuenta y mantienes el acceso hasta el final del periodo pagado.`],
    ],
  },
};

const find = (slug: string) => (Object.hasOwn(docs, slug) ? docs[slug] : notFound());

export async function generateMetadata({ params }: PageProps<"/legal/[doc]">): Promise<Metadata> {
  return { title: find((await params).doc).title };
}

export default async function Legal({ params }: PageProps<"/legal/[doc]">) {
  const doc = find((await params).doc);
  const settings = await getSettings();
  const contact = settings.contactEmail
    ? `Escríbenos a ${settings.contactEmail}.`
    : "Escríbenos desde el apartado de ayuda de tu cuenta.";
  return (
    <article className="contenedor max-w-3xl! pt-12">
      <h1 className="text-5xl text-oro">{doc.title}</h1>
      {doc.sections(settings, contact).map(([title, body]) => (
        <section key={title} className="mt-9">
          <h2 className="text-2xl">{title}</h2>
          <p className="mt-2 leading-relaxed whitespace-pre-line text-niebla">{body}</p>
        </section>
      ))}
    </article>
  );
}
