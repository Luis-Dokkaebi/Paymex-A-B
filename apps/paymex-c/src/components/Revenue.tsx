"use client";

import { ARR_EXCLUDES, ARR_STEPS, REPORTED } from "@/lib/metrics";
import { useStore } from "@/lib/store";
import { arr, reconcile, type Breakdown } from "@/lib/unit";
import { fmt, money, pct } from "@/shared/quant/format";
import { MaybeField } from "./MaybeField";
import { Info, Origin } from "./Source";

const usd = (v: number) => money(v, "USD");
const PARTS: [keyof Breakdown, string][] = [
  ["subscriptions", "Suscripciones"],
  ["services", "Servicios recurrentes"],
  ["implementation", "Implementación"],
  ["projects", "Proyectos únicos"],
];

/** Desglose de los pagos reportados y las tres cifras de ingreso, siempre separadas. */
export function Revenue() {
  const { state, save, persisted } = useStore();
  const r = reconcile(state.breakdown, REPORTED.paidUsd);
  const annual = arr(state.mrr);
  return (
    <>
      <section className="wrap mt-24 grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]" aria-labelledby="desglose">
        <div>
          <h2 id="desglose" className="h2">¿De qué están hechos los USD 200,000?</h2>
          <p className="mt-4 text-lg" style={{ color: "var(--mut)" }}>
            Una suscripción se repite; un proyecto no. Hasta separar los pagos, no se sabe qué parte volverá el mes siguiente. Captura aquí el desglose cuando lo tengas.
          </p>
        </div>
        <div>
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            {PARTS.map(([k, label]) => (
              <MaybeField key={k} label={label} prefix="USD" value={state.breakdown[k]} onChange={(v) => save((s) => ({ ...s, breakdown: { ...s.breakdown, [k]: v } }))} />
            ))}
          </div>
          <div className="mt-6 flex h-4 overflow-hidden rounded-[4px] border" style={{ borderColor: "var(--strong)" }} aria-hidden="true">
            {PARTS.map(([k], i) => {
              const v = state.breakdown[k] ?? 0;
              return v > 0 && <i key={k} style={{ width: `${(v / Math.max(REPORTED.paidUsd, r.sum)) * 100}%`, background: i < 2 ? "var(--ink)" : "var(--strong)", borderRight: "2px solid var(--bg)" }} />;
            })}
          </div>
          <p className="mt-3" aria-live="polite">
            {r.state === "vacio" && <>Por conciliar: <span className="num">{usd(REPORTED.paidUsd)}</span>.</>}
            {r.state === "parcial" && (r.gap < 0.5 ? "El total cuadra, pero faltan categorías por capturar. Si una no tuvo pagos, escribe 0." : <>Faltan <span className="num">{usd(r.gap)}</span> por clasificar.</>)}
            {r.state === "excede" && <span style={{ color: "var(--bad-ink)" }}>El desglose rebasa lo reportado por <span className="num">{usd(-r.gap)}</span>. Revisa las cifras.</span>}
            {r.recurringShare !== null && <>Cuadra con lo reportado. <b><span className="num">{pct(r.recurringShare)}</span> fue recurrente</b>, según lo que capturaste.</>}
          </p>
          {!persisted && <p className="field-error">Tu navegador no permite guardar. Lo capturado se pierde al recargar.</p>}
        </div>
      </section>

      <section className="mt-24 py-16" style={{ background: "var(--sunken)" }} aria-labelledby="arr">
        <div className="wrap">
          <div className="grid items-end gap-x-10 gap-y-4 lg:grid-cols-2">
            <h2 id="arr" className="h2">Tres cifras de ingreso que no se mezclan</h2>
            <p className="text-lg" style={{ color: "var(--mut)" }}>El ARR sale del ingreso mensual recurrente vigente. Anualizar los pagos de estos seis meses daría una cifra falsa.</p>
          </div>
          <ol className="mt-10 grid gap-4 lg:grid-cols-3">
            <li className="src p-6" data-kind="reportado">
              <Origin kind="reportado" />
              <h3 className="mt-5 font-semibold">Pagos históricos</h3>
              <p className="num mt-1 text-3xl">{usd(REPORTED.paidUsd)}</p>
              <p className="mt-2 text-sm" style={{ color: "var(--mut)" }}>En seis meses, sin desglosar.</p>
            </li>
            <li className="src p-6" data-kind="medir" style={{ background: "var(--bg)" }}>
              <Origin kind="medir" />
              <h3 className="mt-5 flex items-center font-semibold">Ingreso mensual recurrente<Info about="ingreso mensual recurrente (MRR)">MRR: lo que pagan cada mes las suscripciones y compromisos recurrentes vigentes, verificado contra contratos.</Info></h3>
              <MaybeField label="MRR verificado contra contratos" prefix="USD" placeholder="Por conciliar" value={state.mrr} onChange={(v) => save((s) => ({ ...s, mrr: v }))} />
            </li>
            <li className="src p-6" data-kind={annual === null ? "medir" : "calculo"} style={{ background: "var(--bg)" }}>
              <Origin kind={annual === null ? "medir" : "calculo"} />
              <h3 className="mt-5 flex items-center font-semibold">ARR<Info about="ARR">ARR = MRR recurrente vigente × 12.</Info></h3>
              <p className="num mt-1 text-3xl" aria-live="polite">{annual === null ? "Por verificar" : usd(annual)}</p>
              <p className="mt-2 text-sm" style={{ color: "var(--mut)" }}>{annual === null ? "Aparece cuando captures el MRR verificado." : "Con el MRR que capturaste en este navegador."}</p>
            </li>
          </ol>

          <div className="mt-14 grid gap-12 lg:grid-cols-2">
            <div>
              <h3 className="text-xl font-semibold">Hitos de ARR</h3>
              <ol className="mt-4">
                {ARR_STEPS.map((a) => (
                  <li key={a} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 border-b py-4" style={{ borderColor: "var(--strong)" }}>
                    <span><b className="num text-2xl font-medium">${fmt(a / 1000)}K</b> <span style={{ color: "var(--mut)" }}>= USD <span className="num">{fmt(a / 12, 2)}</span> recurrentes al mes</span></span>
                    {annual === null ? <Origin kind="objetivo" /> : <span className="tag" data-tone={annual >= a ? "good" : undefined} style={{ background: "var(--bg)" }}>{annual >= a ? "Alcanzado, según captura" : `Falta ${usd(a - annual)}`}</span>}
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <h3 className="text-xl font-semibold">Qué no cuenta como ARR</h3>
              <ul className="mt-4 grid gap-2.5">
                {ARR_EXCLUDES.map((x) => <li key={x} className="flex gap-3"><span aria-hidden="true" className="num" style={{ color: "var(--bad)" }}>×</span>{x}</li>)}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
