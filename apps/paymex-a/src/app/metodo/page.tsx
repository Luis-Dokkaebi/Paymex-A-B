import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Método y API" };

const TOOLS = [
  ["Forward", "Fija el tipo de cambio para una fecha.", "Obliga aunque el mercado mejore. Riesgo de contraparte y posibles garantías."],
  ["Futuros", "Contrato estándar en un mercado organizado.", "Tamaño fijo, margen diario y riesgo de base."],
  ["Opción", "Protege del movimiento adverso y conserva el favorable.", "Cuesta una prima que normalmente no se recupera."],
  ["Swap", "Intercambia flujos de tasas o divisas.", "Exige calendario, colateral y documentación. No está en el simulador."],
  ["Cobertura natural", "Compensa cobros y pagos en la misma moneda.", "Solo sirve si las fechas coinciden."],
  ["ETF inverso", "Producto cotizado que se mueve al revés.", "Se recompone a diario y se desvía. No equivale a cubrir 30, 60 o 90 días. Excluido."],
  ["Derivado de commodity", "Solo si hay relación económica demostrable.", "Una correlación pasada puede romperse. Excluido."],
];
const PHASES = [
  ["Simulación", "Operaciones históricas anonimizadas, backtest y pruebas de estrés. Sin dinero real.", "Aquí estamos"],
  ["Piloto con institución autorizada", "Cotizaciones reales bajo convenio, límites por contraparte y aprobación humana de cada operación.", "No iniciado"],
  ["Escalamiento controlado", "Monitoreo independiente, validación periódica y revisión legal, fiscal y de seguridad.", "No iniciado"],
];
const SAMPLE = `curl https://paymex-a.vercel.app/api/v1/analyze \\
  -H "Authorization: Bearer $ENGINE_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"side":"exportador","currency":"USD",
       "amount":1000000,"days":60,
       "ref":19.6,"coverage":0.8}'`;

export default function Page() {
  return (
    <div className="wrap pb-20 pt-10 lg:pt-14">
      <h1 className="wide max-w-[24ch] text-[clamp(1.8rem,3.8vw,2.8rem)] font-semibold leading-[1.1]">El riesgo no desaparece. Cambia de manos.</h1>
      <p className="mt-4 max-w-[66ch] text-lg leading-relaxed" style={{ color: "var(--mut)" }}>
        Cubrir significa pagar para que alguien más cargue con una parte. Estas son las herramientas, lo que cuesta cada una y lo que el motor todavía no hace.
      </p>

      <section className="panel mt-10">
        <h2 className="p-5 pb-2 text-lg font-semibold sm:px-7 sm:pt-7">Instrumentos</h2>
        <div className="scroll-x px-1 pb-3 sm:px-3">
          <table className="tbl min-w-[40rem]">
            <thead><tr><th>Instrumento</th><th>Para qué sirve</th><th>Qué cuesta o arriesga</th></tr></thead>
            <tbody>{TOOLS.map(([a, b, c]) => <tr key={a}><th scope="row" className="whitespace-nowrap">{a}</th><td>{b}</td><td style={{ color: "var(--mut)" }}>{c}</td></tr>)}</tbody>
          </table>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="panel p-5 sm:p-7">
          <h2 className="text-lg font-semibold">Qué minimiza el motor</h2>
          <pre className="num scroll-x mt-4 rounded-md p-4 text-sm leading-relaxed" style={{ background: "var(--bg)" }}>{`pérdida esperada
+ λ × CVaR 97.5%
+ γ × costo de cobertura
+ 0.10 × margen inmovilizado`}</pre>
          <p className="mt-4" style={{ color: "var(--mut)" }}>
            Evalúa mezclas de forward, opción y futuros en pasos de 10%, descarta las que rompen un límite y elige la que queda mejor en la peor de cinco versiones del mercado.
          </p>
          <p className="mt-3" style={{ color: "var(--mut)" }}>
            El costo cuenta dos veces a propósito: dentro de la pérdida y como penalización propia. Con γ en cero solo contaría una.
          </p>
        </section>
        <section className="panel p-5 sm:p-7">
          <h2 className="text-lg font-semibold">Quién puede asumir el riesgo</h2>
          <p className="mt-3" style={{ color: "var(--mut)" }}>
            Bancos, aseguradoras, reaseguradoras y contrapartes de derivados con autorización, capital y contrato. También otra empresa con la exposición contraria, si el acuerdo es viable.
          </p>
          <p className="mt-3" style={{ color: "var(--mut)" }}>
            Hoy no hay ninguna conectada. Un fondo no puede vender seguros, captar depósitos ni garantizar pagos sin las autorizaciones correspondientes.
          </p>
          <p className="mt-3" style={{ color: "var(--mut)" }}>
            Cada contraparte se evaluaría por solvencia, concentración, colateral, documentación, jurisdicción y riesgo de liquidación.
          </p>
        </section>
      </div>

      <section className="mt-14">
        <h2 className="text-2xl font-semibold">Camino al piloto</h2>
        <ol className="mt-5 grid gap-6 md:grid-cols-3">
          {PHASES.map(([a, b, c], i) => (
            <li key={a} className="border-t-2 pt-4" style={{ borderColor: i ? "var(--strong)" : "var(--act)" }}>
              <h3 className="font-semibold">{i + 1}. {a}</h3>
              <p className="mt-2" style={{ color: "var(--mut)" }}>{b}</p>
              <p className="mt-3"><span className="tag" data-tone={i ? undefined : "good"}>{c}</span></p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-14 grid gap-6 lg:grid-cols-2" id="api">
        <div>
          <h2 className="text-2xl font-semibold">API</h2>
          <p className="mt-3 max-w-[58ch]" style={{ color: "var(--mut)" }}>
            Paymex B consulta este motor desde su servidor con una llave. Sin la llave correcta, la API responde 401. La respuesta siempre declara <code className="num">kind: simulacion</code>, la versión del modelo y los supuestos usados.
          </p>
          <table className="tbl mt-5">
            <tbody>
              {[["GET", "/api/v1/health", "Estado, abierta"], ["GET", "/api/v1/market", "FIX de Banxico con fecha, si hay token"], ["POST", "/api/v1/analyze", "Análisis de una operación, con llave"]].map(([m, p, d]) => (
                <tr key={p}><td className="num !pl-0">{m}</td><td className="num">{p}</td><td style={{ color: "var(--mut)" }}>{d}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4"><Link className="link" href="/api/v1/openapi" prefetch={false}>Especificación OpenAPI</Link></p>
        </div>
        <pre className="num scroll-x panel p-5 text-sm leading-relaxed">{SAMPLE}</pre>
      </section>
    </div>
  );
}
