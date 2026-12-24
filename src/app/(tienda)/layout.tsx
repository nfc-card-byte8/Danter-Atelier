import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { WhatsappIcon } from "@/components/icons";
import { getSettings, whatsappLink } from "@/lib/settings";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const chat = whatsappLink(await getSettings(), "Hola, me gustaría hacer una consulta sobre Danter Atelier.");
  return (
    <>
      <Header />
      <main id="contenido" className="min-h-[60vh]">{children}</main>
      <Footer />
      {chat && (
        <a
          href={chat}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed right-4 bottom-4 z-20 flex min-h-13 items-center gap-2.5 rounded-full bg-[#0b7a4b] px-4 font-bold text-white shadow-xl hover:bg-[#096640] sm:right-6 sm:bottom-6"
        >
          <WhatsappIcon />
          <span className="max-sm:sr-only">Habla con el atelier</span>
        </a>
      )}
    </>
  );
}
