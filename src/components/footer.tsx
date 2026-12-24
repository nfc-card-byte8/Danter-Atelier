import Image from "next/image";
import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { socialNetworks } from "@/lib/settings-defaults";

export async function Footer() {
  const settings = await getSettings();
  const socials = socialNetworks.filter(([key]) => settings[key]);
  const column = "grid content-start gap-1 [&_a]:py-1.5 [&_a:hover]:text-oro-claro";
  return (
    <footer className="mt-24 border-t">
      <div className="contenedor grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <Image src="/marca/logo.png" alt="Danter Atelier" width={210} height={179} />
          <p className="mt-4 font-titulo text-xl text-oro-claro">Donde el pensamiento aprende a existir.</p>
          {settings.address && <p className="mt-3 whitespace-pre-line text-niebla">{settings.address}</p>}
        </div>
        <nav aria-label="Tienda" className={column}>
          <Link href="/tienda">Todas las piezas</Link>
          <Link href="/a-medida">Cita a medida</Link>
          <Link href="/club">Club Danter</Link>
          <Link href="/colabora">Colabora con el atelier</Link>
        </nav>
        <nav aria-label="Ayuda" className={column}>
          <Link href="/cuenta/pedidos">Mis pedidos</Link>
          <Link href="/cuenta/soporte">Ayuda y soporte</Link>
          <Link href="/legal/condiciones">Compras y devoluciones</Link>
          <Link href="/legal/privacidad">Privacidad y cookies</Link>
          <Link href="/legal/aviso">Aviso legal</Link>
        </nav>
        {(socials.length > 0 || settings.contactEmail) && (
          <div className={column}>
            {socials.map(([key, label]) => (
              <a key={key} href={settings[key]} target="_blank" rel="noopener noreferrer">
                {label}
              </a>
            ))}
            {settings.contactEmail && <a href={`mailto:${settings.contactEmail}`} className="break-all">{settings.contactEmail}</a>}
          </div>
        )}
      </div>
    </footer>
  );
}
