import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import { Desk } from "@/components/Desk";
import { Footer, Header } from "@/components/Chrome";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
const plex = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://paymex-a.vercel.app"),
  title: { default: "Paymex A · Medallion LATAM Engine", template: "%s · Paymex A" },
  description: "Motor cuantitativo para medir exposición cambiaria, comparar coberturas y auditar cada decisión. Simulación, sin ejecución de órdenes.",
  openGraph: { title: "Paymex A · Medallion LATAM Engine", description: "Mide la exposición, compara coberturas y audita cada decisión.", locale: "es_MX", type: "website" },
};
export const viewport: Viewport = { themeColor: "#0b1220" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${archivo.variable} ${plex.variable}`}>
      <body>
        <a href="#contenido" className="btn sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50">Ir al contenido</a>
        <Header />
        <Desk>
          <main id="contenido">{children}</main>
        </Desk>
        <Footer />
      </body>
    </html>
  );
}
