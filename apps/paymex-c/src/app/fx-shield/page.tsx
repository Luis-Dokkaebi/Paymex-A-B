import type { Metadata } from "next";
import { Client } from "@/components/shield/Client";

export const metadata: Metadata = { title: "FX Shield" };

export default function Page() {
  return (
    <>
      <section className="wrap pt-10 lg:pt-16">
        <h1 className="wide max-w-[22ch] text-[clamp(2rem,4.8vw,3.6rem)] font-semibold leading-[1.05]">Tu margen puede cambiar mientras esperas el cobro internacional</h1>
        <p className="mt-5 max-w-[62ch] text-lg leading-relaxed sm:text-xl" style={{ color: "var(--mut)" }}>Pay Mex mide tu exposición y conecta alternativas de cobertura con proveedores habilitados. Hoy el análisis funciona como simulación y la conexión con proveedores está pendiente.</p>
      </section>
      <Client />
    </>
  );
}
