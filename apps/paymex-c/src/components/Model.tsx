import { EQUATIONS, MODELS, type State } from "@/lib/science";

const TONE: Record<State, string | undefined> = { Probado: "good", Prototipo: undefined, "Investigación": "warn", Pendiente: "warn" };
export const Tag = ({ s }: { s: State }) => <span className="tag" data-tone={TONE[s]}>{s}</span>;

export function Equations() {
  return (
    <dl className="mt-8 border-t" style={{ borderColor: "var(--strong)" }}>{EQUATIONS.map(([a, f, d]) => <div key={a} className="grid gap-x-10 gap-y-2 border-b py-5 lg:grid-cols-[14rem_minmax(0,1fr)_minmax(0,1fr)]" style={{ borderColor: "var(--strong)" }}><dt className="font-semibold">{a}</dt><dd className="num text-[1.0625rem] break-words">{f}</dd><dd style={{ color: "var(--mut)" }}>{d}</dd></div>)}</dl>
  );
}

export function Models() {
  return (
    <>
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
    </>
  );
}
