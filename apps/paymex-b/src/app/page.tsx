import Link from "next/link";
import { Gap } from "@/components/Gap";
import { Outcomes } from "@/components/Outcomes";
import { VENTURE } from "@/lib/venture";
import { PROVIDERS } from "@/lib/providers";
import { analyze, COVER_LIMIT } from "@/shared/quant/analysis";
import { mxn, pct } from "@/shared/quant/format";
import { VentureN4 } from "@/shared/ui/VentureN4";

const TERMS: [string, string, "Definido" | "Simulado" | "Falta proveedor"][] = [
  ["Qué riesgo se cubre", "El movimiento del tipo de cambio entre la firma y la liquidación. No cubre que tu cliente deje de pagar.", "Definido"],
  ["Qué monto", "El porcentaje de la factura que elijas, de 0% a 100%.", "Definido"],
  ["Durante cuánto tiempo", "Hasta la fecha de cobro o pago: 30, 60, 90 días u otro plazo.", "Definido"],
  ["Cuánto cuesta", "El simulador lo estima. El precio final lo fija el proveedor.", "Simulado"],
  ["Qué activa el pago", "Que el tipo de cambio pactado como índice cruce tu nivel protegido en la fecha de liquidación.", "Definido"],
  ["Exclusiones, deducible y límite", `En la simulación, límite de ${pct(COVER_LIMIT)}. Las exclusiones reales van en el contrato.`, "Simulado"],
  ["Quién responde", "Un proveedor autorizado. Todavía no hay uno conectado.", "Falta proveedor"],
  ["Cuándo y cómo se paga", "Lo define el contrato del proveedor.", "Falta proveedor"],
];

const MONEY = [
  ["Prima o precio", "Es del proveedor que asume el riesgo."],
  ["Tarifa de Pay Mex", "Se cobra y se muestra aparte."],
  ["Capital y colateral", "Respaldan la obligación. No son ingreso."],
  ["Cobertura, reaseguro y operación", "Costos del proveedor."],
  ["Resultado financiero", "Ganancia o pérdida de quien asumió el riesgo."],
];

export default function Page() {
  const ex = analyze({ side: "exportador", currency: "USD", amount: 1_000_000, days: 60, ref: 19.6, coverage: 0.8, deductible: 0 }).indicative;
  const max = Math.max(...ex.lines.map((l) => l.value));
  return (
    <>
      <Gap />
      <Outcomes />

      <section className="wrap mt-24 grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <div>
          <h2 className="wide text-[clamp(1.6rem,3.2vw,2.4rem)] font-semibold leading-[1.1]">No compras una predicción. Compras un contrato.</h2>
          <p className="mt-4 text-lg" style={{ color: "var(--mut)" }}>Antes de firmar, estas ocho preguntas deben tener respuesta. Hoy cuatro están definidas, dos se simulan y dos esperan a un proveedor.</p>
        </div>
        <dl className="border-t" style={{ borderColor: "var(--strong)" }}>
          {TERMS.map(([q, a, ok]) => (
            <div key={q} className="grid gap-x-6 gap-y-1 border-b py-4 sm:grid-cols-[13rem_minmax(0,1fr)_auto]" style={{ borderColor: "var(--line)" }}>
              <dt className="font-semibold">{q}</dt>
              <dd style={{ color: "var(--mut)" }}>{a}</dd>
              <dd><span className="tag" data-tone={ok === "Definido" ? "good" : ok === "Falta proveedor" ? "warn" : undefined}>{ok}</span></dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-24 py-16" style={{ background: "var(--sunken)" }}>
        <div className="wrap grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <h2 className="wide text-[clamp(1.6rem,3.2vw,2.4rem)] font-semibold leading-[1.1]">De qué está hecho el precio</h2>
            <p className="mt-4 text-lg" style={{ color: "var(--mut)" }}>
              Ejemplo simulado: cobro de USD 1,000,000 a 60 días con 80% protegido. Si el dólar no cae, este costo normalmente no se devuelve.
            </p>
            <p className="mt-6"><span className="num text-4xl">{mxn(ex.total)}</span><br /><span style={{ color: "var(--mut)" }}>{pct(ex.rate, 1)} del valor protegido, con cargas supuestas</span></p>
          </div>
          <ul className="grid content-start gap-5">
            {ex.lines.map((l) => (
              <li key={l.label}>
                <div className="flex items-baseline justify-between gap-4"><b className="font-semibold">{l.label}</b><span className="num">{mxn(l.value)}</span></div>
                <i className="mt-1.5 block h-2 rounded-r-[4px]" style={{ width: `${(l.value / max) * 100}%`, background: "var(--ink)" }} aria-hidden="true" />
                <p className="mt-1.5 text-sm" style={{ color: "var(--mut)" }}>{l.why}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap mt-24 grid gap-x-16 gap-y-12 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl font-semibold">Quién respalda la protección</h2>
          <p className="mt-3"><span className="tag" data-tone={PROVIDERS.length ? "good" : "warn"}>{PROVIDERS.length ? `${PROVIDERS.length} proveedores conectados` : "Ningún proveedor conectado"}</span></p>
          <p className="mt-4 text-lg" style={{ color: "var(--mut)" }}>
            Debe ser un banco, una aseguradora, una reaseguradora o una contraparte con autorización, capital y contrato. Pay Mex es la plataforma: registra, calcula y da seguimiento. No emite pólizas ni garantiza pagos.
          </p>
          <p className="mt-4 text-lg" style={{ color: "var(--mut)" }}>
            Mientras no haya proveedor, puedes simular y preparar tu solicitud. No puedes contratar ni pagar.
          </p>
        </div>
        <div>
          <h2 className="text-2xl font-semibold">A dónde va cada peso</h2>
          <dl className="mt-4">
            {MONEY.map(([a, b]) => (
              <div key={a} className="grid gap-x-6 border-b py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]" style={{ borderColor: "var(--line)" }}>
                <dt className="font-semibold">{a}</dt><dd style={{ color: "var(--mut)" }}>{b}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="wrap my-28">
        <p className="wide max-w-[30ch] text-[clamp(1.6rem,3.8vw,2.9rem)] font-semibold leading-[1.12]">
          Conoce tu exposición. Compara el costo de protegerla. Decide cuánto riesgo conservas y cuánto transfieres.
        </p>
        <Link href="/simular" className="btn mt-8">Simular mi operación</Link>
      </section>

      <section aria-label="Mapa de la venture"><VentureN4 data={VENTURE} /></section>
    </>
  );
}
