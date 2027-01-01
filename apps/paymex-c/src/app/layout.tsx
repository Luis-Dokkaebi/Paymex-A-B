import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import { Footer, Header } from "@/components/Chrome";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
const plex = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://paymex-c.vercel.app"),
  title: { default: "Pay Mex Safe · FX Shield", template: "%s · Pay Mex Safe" },
  description: "Mide cuánto puede perder tu margen mientras esperas un cobro internacional y compara alternativas de cobertura.",
  robots: { index: false },
  openGraph: { title: "Pay Mex Safe · FX Shield", description: "Convierte la volatilidad del dólar en un riesgo que se mide, se compara y se transfiere.", locale: "es_MX", type: "website" },
};
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${archivo.variable} ${plex.variable}`}>
      <body>
        <a href="#contenido" className="btn sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50">Ir al contenido</a>
        <Header />
        <main id="contenido">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
