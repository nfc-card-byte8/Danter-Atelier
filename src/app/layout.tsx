import type { Metadata, Viewport } from "next";
import { Cormorant, Lato } from "next/font/google";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

const cormorant = Cormorant({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-cormorant" });
const lato = Lato({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-lato" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Danter Atelier, alta costura en Málaga", template: "%s | Danter Atelier" },
  description:
    "Prendas de autor, sastrería mediterránea y línea deportiva. Compra online o reserva tu cita a medida en Málaga.",
  openGraph: { locale: "es_ES", type: "website", siteName: "Danter Atelier", images: ["/marca/logo-completo.jpg"] },
};
export const viewport: Viewport = { themeColor: "#0c1325" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${cormorant.variable} ${lato.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
