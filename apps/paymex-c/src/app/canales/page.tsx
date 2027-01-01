import type { Metadata } from "next";
import { Cac } from "@/components/Cac";
import { Channels } from "@/components/Channels";
import { Origin } from "@/components/Source";

export const metadata: Metadata = { title: "Canales y CAC" };

export default function Page() {
  return (
    <>
      <section className="wrap pt-10 lg:pt-16">
        <h1 className="wide max-w-[22ch] text-[clamp(2rem,4.8vw,3.6rem)] font-semibold leading-[1.05]">¿Qué canal trae clientes que pagan?</h1>
        <p className="mt-5 max-w-[64ch] text-lg leading-relaxed sm:text-xl" style={{ color: "var(--mut)" }}>
          Product-channel fit significa que el producto se distribuye eficazmente por uno o varios canales que alcanzan al cliente correcto, con coste y ciclo comercial sostenibles. Hoy es una hipótesis: ningún canal tiene atribución documentada.
        </p>
        <p className="mt-4"><Origin kind="validacion" /></p>
      </section>
      <Channels />
      <section className="wrap my-24" aria-labelledby="cac">
        <div className="grid items-start gap-x-10 gap-y-6 lg:grid-cols-2">
          <div>
            <h2 id="cac" className="h2">Cuánto cuesta conseguir un cliente</h2>
            <p className="mt-4 text-lg" style={{ color: "var(--mut)" }}>CAC = gastos de ventas, marketing, comisiones y otros costes de adquisición ÷ clientes pagadores nuevos del mismo periodo.</p>
          </div>
          <div className="src p-5" data-kind="medir">
            <Origin kind="medir" />
            <p className="mt-2 font-semibold">CAC histórico: no calculado. Falta desglose de costes de adquisición.</p>
            <p className="mt-1" style={{ color: "var(--mut)" }}>Los USD 200,000 son pagos recibidos, no gasto. Dividirlos entre 52 no da el CAC.</p>
          </div>
        </div>
        <p className="mt-8 max-w-[70ch]">Mientras tanto, prueba qué tendría que ser cierto para que la venta sea rentable. Estos valores no son el CAC de Pay Mex ni una predicción.</p>
        <Cac />
      </section>
    </>
  );
}
