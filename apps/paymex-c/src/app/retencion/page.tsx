import type { Metadata } from "next";
import { Cohorts } from "@/components/Cohorts";
import { Simulators } from "@/components/Simulators";

export const metadata: Metadata = { title: "Retención y product-market fit" };

export default function Page() {
  return (
    <>
      <section className="wrap pt-10 lg:pt-16">
        <h1 className="wide max-w-[20ch] text-[clamp(2rem,4.8vw,3.6rem)] font-semibold leading-[1.05]">¿Quién se queda y por qué?</h1>
        <p className="mt-5 max-w-[64ch] text-lg leading-relaxed sm:text-xl" style={{ color: "var(--mut)" }}>
          De los 52 reportados falta saber cuántos pagan de forma recurrente, cuántos usan el producto y cuántos contratan servicios. Aquí se mide con sus fechas, no con supuestos.
        </p>
      </section>
      <Cohorts />
      <Simulators />
    </>
  );
}
