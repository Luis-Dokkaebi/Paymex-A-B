import type { Metadata } from "next";
import Link from "next/link";
import { Review } from "@/components/Review";
import { Info, Origin } from "@/components/Source";
import { MODELS, PLATFORM, type State } from "@/lib/science";
import { evidence } from "@/lib/server/evidence";
import { fmt, pct } from "@/shared/quant/format";

export const metadata: Metadata = { title: "Hipótesis, tesis y modelo" };
export const dynamic = "force-static";

const TONE: Record<State, string | undefined> = { Probado: "good", Prototipo: undefined, "Investigación": "warn", Pendiente: "warn" };
const Tag = ({ s }: { s: State }) => <span className="tag" data-tone={TONE[s]}>{s}</span>;

const EQ: [string, string, string][] = [
  ["Estado del sistema", "xₜ = (Sₜ, σₜ, rₜ, qₜ, Lₜ, Cₜ, τₜ, zₜ)", "Tipo de cambio, volatilidad, tasas, liquidez, exposición, contraparte, tiempo restante y régimen."],
  ["Utilidad de cada jugador", "Uᵢ(aᵢ, a₋ᵢ; xₜ)", "Cliente, proveedor, contraparte, mercado y plataforma. Hoy se modelan cliente y proveedor."],
  ["Equilibrio de Nash", "Uᵢ(a*ᵢ, a*₋ᵢ) ≥ Uᵢ(aᵢ, a*₋ᵢ)", "Nadie gana si cambia solo. Puede haber varios equilibrios o ninguno puro."],
  ["Cartera de coberturas", "min_w CVaRₐ(L(w)) + λ·Costo(w) + γ·Contraparte(w)", "Sujeto a exposición, liquidez, colateral, elegibilidad, plazo y presupuesto. La versión actual compara instrumentos de uno en uno y no incluye riesgo de contraparte."],
  ["Paridad cubierta", "F ≈ S · (1 + r_dom·T) / (1 + r_ext·T)", "Relación teórica entre spot, forward y tasas. No elimina spreads, controles ni riesgo de contraparte."],
];

export default function Page() {
  const e = evidence();
  const fail = e.acerbi.pValue < 0.05;
  const tests: [string, string, string, boolean | null][] = [
    ["Kupiec: ¿fallan tantos días como debería?", `${e.kupiec.exceptions} excepciones; se esperaban ${fmt(e.kupiec.expected)}. p = ${fmt(e.kupiec.pValue, 3)}`, "Cuenta los días en que la pérdida rebasó el VaR de 95% a un día.", e.kupiec.pValue >= 0.05],
    ["Acerbi-Szekely: ¿la cola es tan mala como dice?", `Z = ${fmt(e.acerbi.z, 2)}. p = ${fmt(e.acerbi.pValue, 3)}`, "Cerca de cero es correcto. Negativo significa que las pérdidas extremas son peores que las previstas.", !fail],
    ["Calibración del régimen (Brier)", `${fmt(e.brier.model, 3)} frente a ${fmt(e.brier.naive, 3)} sin modelo`, "Menor es mejor. Se puede medir porque la serie es sintética y se conoce el régimen verdadero.", e.brier.model < e.brier.naive],
    ["Estabilidad de la volatilidad", `${pct(e.stability[0], 1)} en la primera mitad, ${pct(e.stability[1], 1)} en la segunda`, "Pronóstico de GARCH ajustado por separado en cada mitad.", null],
  ];
  return (
    <>
      <section className="wrap pt-10 lg:pt-16">
        <h1 className="wide max-w-[20ch] text-[clamp(2rem,4.8vw,3.6rem)] font-semibold leading-[1.05]">Hipótesis, tesis y modelo</h1>
        <div className="mt-10 grid gap-x-14 gap-y-8 lg:grid-cols-2">
          <div><h2 className="text-xl font-semibold">Hipótesis</h2><p className="mt-2 text-lg leading-relaxed">Muchas empresas absorben pérdidas cambiarias como merma porque nadie les mide la exposición ni les compara el costo de transferirla.</p></div>
          <div><h2 className="text-xl font-semibold">Tesis</h2><p className="mt-2 text-lg leading-relaxed">Si el riesgo se mide por operación y se comparan rutas con varios proveedores, transferirlo puede costar menos que conservarlo. No hace falta acertar hacia dónde va el dólar.</p></div>
        </div>
      </section>

      <section className="wrap mt-24" aria-labelledby="pruebas">
        <div className="grid items-end gap-x-14 gap-y-4 lg:grid-cols-2">
          <h2 id="pruebas" className="h2">{fail ? "Una prueba falla, y la mostramos" : "Qué dicen las pruebas"}</h2>
          <p className="text-lg" style={{ color: "var(--mut)" }}>{fail ? "El VaR diario acierta en cuántas veces falla, pero subestima qué tan grave es cada falla. Antes de usarlo con dinero real hace falta un modelo de colas más pesadas." : "Resultados del VaR diario sobre la serie de prueba."}</p>
        </div>
        <div className="src mt-8 p-5 sm:p-8" data-kind="simulado">
          <div className="flex flex-wrap justify-between gap-3"><Origin kind="simulado" /><span className="text-sm" style={{ color: "var(--mut)" }}>Serie sintética de {fmt(e.days)} días, reproducible. No describe al mercado.</span></div>
          <ul className="panel mt-5 px-5 sm:px-6">
            {tests.map(([a, b, f, ok]) => <li key={a} className="grid items-center gap-x-6 gap-y-1 border-b py-4 last:border-b-0 md:grid-cols-[minmax(0,5fr)_minmax(0,5fr)_6rem]" style={{ borderColor: "var(--line)" }}><span className="flex items-center font-semibold">{a}<Info about={a}>{f}</Info></span><span className="num text-[0.9375rem]">{b}</span><span>{ok !== null && <span className="tag" data-tone={ok ? "good" : "bad"}>{ok ? "Pasa" : "Falla"}</span>}</span></li>)}
          </ul>
          <p className="mt-4 max-w-[80ch] text-sm" style={{ color: "var(--mut)" }}>El modelo de régimen se prueba con la misma estructura que generó la serie, así que con datos reales rendirá peor. Faltan por medir: riesgo de base y correlación en estrés, costo de ejecución, concentración por contraparte y disponibilidad.</p>
        </div>
      </section>

      <section className="wrap mt-24" aria-labelledby="modelos">
        <h2 id="modelos" className="h2">Cada modelo, para qué sirve y qué le falta</h2>
        <ul className="mt-8 border-t" style={{ borderColor: "var(--strong)" }}>
          {MODELS.map((m) => (
            <li key={m.name} className="border-b" style={{ borderColor: "var(--line)" }}>
              <details>
                <summary className="grid items-baseline gap-x-6 gap-y-1 py-4 md:grid-cols-[17rem_minmax(0,1fr)_8rem]"><b className="text-lg font-semibold">{m.name}</b><span style={{ color: "var(--mut)" }}>{m.does}</span><span><Tag s={m.state} /></span></summary>
                <dl className="grid gap-x-8 gap-y-3 pb-5 sm:grid-cols-3 md:pl-[18.5rem]">{([["Entra", m.inputs], ["Sale", m.output], ["Límite", m.limit]] as const).map(([a, b]) => <div key={a}><dt className="text-sm font-semibold">{a}</dt><dd className="text-[0.9375rem]">{b}</dd></div>)}</dl>
              </details>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm" style={{ color: "var(--mut)" }}>Toca un modelo para ver entradas, salidas y límites. «Probado» significa con pruebas automáticas en código, no validado con datos de mercado.</p>
      </section>

      <section className="mt-24 py-16" style={{ background: "var(--sunken)" }} aria-labelledby="ecuaciones">
        <div className="wrap">
          <h2 id="ecuaciones" className="h2">Las ecuaciones</h2>
          <dl className="mt-8 border-t" style={{ borderColor: "var(--strong)" }}>{EQ.map(([a, f, d]) => <div key={a} className="grid gap-x-10 gap-y-2 border-b py-5 lg:grid-cols-[14rem_minmax(0,1fr)_minmax(0,1fr)]" style={{ borderColor: "var(--strong)" }}><dt className="font-semibold">{a}</dt><dd className="num text-[1.0625rem] break-words">{f}</dd><dd style={{ color: "var(--mut)" }}>{d}</dd></div>)}</dl>
          <p className="mt-5 max-w-[76ch] text-sm" style={{ color: "var(--mut)" }}>Los pesos, la calibración y las reglas de selección no se publican. Los supuestos, costos, límites y riesgos que afectan a un cliente sí se le muestran antes de contratar.</p>
        </div>
      </section>

      <section className="wrap mt-24" aria-labelledby="ciclo">
        <div className="grid items-end gap-x-14 gap-y-4 lg:grid-cols-2">
          <h2 id="ciclo" className="h2">El modelo propone. Una persona decide.</h2>
          <p className="text-lg" style={{ color: "var(--mut)" }}>Ningún agente puede cambiar una política por su cuenta. Corre una revisión y mira el ciclo completo.</p>
        </div>
        <Review />
      </section>

      <section className="wrap my-24" aria-labelledby="estado">
        <h2 id="estado" className="h2">Qué está listo y qué falta</h2>
        <ul className="mt-8 border-t" style={{ borderColor: "var(--strong)" }}>{PLATFORM.map((p) => <li key={p.name} className="grid items-baseline gap-x-6 gap-y-1 border-b py-4 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_8rem]" style={{ borderColor: "var(--line)" }}><b className="font-semibold">{p.name}</b><span style={{ color: "var(--mut)" }}>{p.note}</span><span><Tag s={p.state} /></span></li>)}</ul>
        <p className="mt-6"><Link href="/fx-shield" className="btn">Analizar exposición</Link></p>
      </section>
    </>
  );
}
