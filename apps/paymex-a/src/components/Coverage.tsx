"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { adverseMove, forwardRate } from "@/shared/quant/fx";
import { buildEngine, DEMO_COSTS, evaluate, lossAt, mixCosts, NAMED_MIXES, optimize, violations, type Mix } from "@/shared/quant/hedge";
import { DEFAULT_SPEC, quantile } from "@/shared/quant/scenarios";
import { compact, fmt, mxn, pct, rate } from "@/shared/quant/format";
import { NumberField, Segmented, Slider } from "@/shared/ui/Controls";
import { histogram, LineChart } from "@/shared/ui/Chart";
import { useDesk } from "./Desk";

const mixText = (m: Mix) =>
  [["forward", m.forward], ["opción", m.opcion], ["futuros", m.futuro]]
    .filter(([, v]) => (v as number) > 0)
    .map(([k, v]) => `${pct(v as number)} ${k}`)
    .join(", ") || "sin cobertura";

export function Coverage() {
  const desk = useDesk();
  const { op, setOp, market, setMarket, policy, setPolicy } = desk;
  const d = useDeferredValue(desk);
  const [picked, setPicked] = useState("optima");

  const r = useMemo(() => {
    const x = { side: d.op.side, amount: d.op.amount, days: d.op.days, ref: d.op.ref };
    const engine = buildEngine(x, d.market, DEMO_COSTS, { ...DEFAULT_SPEC, paths: 3000 });
    const opt = optimize(x, d.market, DEMO_COSTS, { ...DEFAULT_SPEC, paths: 700 }, d.policy, true, 0.1);
    const rows = [
      { id: "optima", name: "Mezcla propuesta", note: mixText(opt.best.mix) + ".", mix: opt.best.mix },
      ...NAMED_MIXES,
    ].map((n) => {
      const e = evaluate(engine, n.mix, d.policy);
      return { ...n, e, breaks: violations(e, d.policy), contracts: mixCosts(x, d.market, DEMO_COSTS, n.mix).fut.contracts };
    });
    const sorted = [...engine.finals].sort((a, b) => a - b);
    return { x, engine, opt, rows, lo: quantile(sorted, 0.005), hi: quantile(sorted, 0.995) };
  }, [d]);

  const sel = r.rows.find((q) => q.id === picked) ?? r.rows[0];
  const bare = r.rows.find((q) => q.id === "nada")!;
  const grid = Array.from({ length: 61 }, (_, i) => r.lo + ((r.hi - r.lo) * i) / 60);
  const line = (m: Mix) => grid.map((f) => [f, -lossAt(r.x, d.market, DEMO_COSTS, m, f)] as [number, number]);
  const same = sel.id === "nada";
  const verb = op.side === "exportador" ? "por cobrar" : "por pagar";

  return (
    <>
      <section className="wrap pt-10 lg:pt-14">
        <h1 className="wide max-w-[24ch] text-[clamp(1.9rem,4.2vw,3.1rem)] font-semibold leading-[1.08]">
          Cuánto cuesta quitarle incertidumbre a una factura en dólares
        </h1>
        <p className="mt-5 max-w-[66ch] text-lg leading-relaxed" style={{ color: "var(--mut)" }}>
          Medallion simula el tipo de cambio hasta la fecha de liquidación, compara instrumentos y propone la mezcla que menos pierde en los
          peores casos sin romper tus límites. No predice hacia dónde irá el dólar.
        </p>
      </section>

      <section className="wrap mt-10 grid items-start gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]" aria-label="Simulador de cobertura">
        <form className="panel grid gap-5 p-5" onSubmit={(e) => e.preventDefault()}>
          <Segmented label="Operación" value={op.side} onChange={(side) => setOp({ side })} options={[{ value: "exportador", label: "Cobro" }, { value: "importador", label: "Pago" }]} />
          <NumberField label="Monto" prefix="USD" value={op.amount} min={10_000} max={500_000_000} onChange={(amount) => setOp({ amount, currency: "USD" })} />
          <Segmented label="Plazo en días" value={op.days} onChange={(days) => setOp({ days })} options={[30, 60, 90].map((v) => ({ value: v, label: String(v) }))} />
          <NumberField label="Tipo de cambio de referencia" suffix="MXN/USD" decimals={4} value={op.ref} min={1} max={100} onChange={(ref) => setOp({ ref })} hint="19.60 es el ejemplo del documento, no un dato de hoy." />
          <details className="border-t pt-4" style={{ borderColor: "var(--line)" }}>
            <summary className="font-semibold">Supuestos de mercado</summary>
            <div className="mt-4 grid gap-4">
              <Slider label="Volatilidad anual" value={market.vol} min={0.04} max={0.35} step={0.005} format={(v) => pct(v, 1)} onChange={(vol) => setMarket({ vol })} />
              <Slider label="Tasa anual en pesos" value={market.rLocal} min={0} max={0.15} step={0.0025} format={(v) => pct(v, 2)} onChange={(rLocal) => setMarket({ rLocal })} />
              <Slider label="Tasa anual en dólares" value={market.rForeign} min={0} max={0.1} step={0.0025} format={(v) => pct(v, 2)} onChange={(rForeign) => setMarket({ rForeign })} />
            </div>
          </details>
          <details open className="border-t pt-4" style={{ borderColor: "var(--line)" }}>
            <summary className="font-semibold">Límites de la política</summary>
            <div className="mt-4 grid gap-4">
              <Slider label="Cobertura máxima" value={policy.maxCoverage} min={0} max={1} step={0.1} format={(v) => pct(v)} onChange={(maxCoverage) => setPolicy({ maxCoverage })} />
              <Slider label="Máximo por contraparte" value={policy.maxCounterparty} min={0} max={1} step={0.1} format={(v) => pct(v)} onChange={(maxCounterparty) => setPolicy({ maxCounterparty })} />
              <NumberField label="Margen disponible" prefix="MXN" value={policy.maxMargin} min={0} max={1e9} onChange={(maxMargin) => setPolicy({ maxMargin })} />
              <NumberField label="Presupuesto de prima" prefix="MXN" value={policy.maxPremium} min={0} max={1e9} onChange={(maxPremium) => setPolicy({ maxPremium })} />
              <Slider label="Aversión a la cola (λ)" value={policy.lambda} min={0} max={4} step={0.25} format={(v) => fmt(v, 2)} onChange={(lambda) => setPolicy({ lambda })} />
            </div>
          </details>
        </form>

        <div className="grid min-w-0 gap-6" aria-busy={d !== desk}>
          <div className="panel p-5 sm:p-7">
            <p className="max-w-[60ch] text-[clamp(1.1rem,1.9vw,1.4rem)] leading-snug">
              Tienes <b className="num font-medium">USD {fmt(op.amount)}</b> {verb} en {op.days} días. En el {pct(1 - policy.alpha, 1)} peor de los casos
              pierdes en promedio <b className="num font-medium">{mxn(bare.e.cvar)}</b>.{" "}
              {same ? "Estás viendo la operación sin cobertura." : (
                <>Con {sel.id === "optima" ? "la mezcla propuesta" : sel.name.toLowerCase()} {sel.e.cvar >= 0 ? "pierdes" : "ganas"}{" "}
                <b className="num font-medium">{mxn(Math.abs(sel.e.cvar))}</b>.</>
              )}
            </p>
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 border-t pt-5 sm:grid-cols-4" style={{ borderColor: "var(--line)" }}>
              {[
                ["Costo al contratar", mxn(sel.e.cost)],
                ["Margen inmovilizado", mxn(sel.e.margin)],
                ["Cobertura", pct(sel.e.coverage)],
                ["Forward teórico", rate(forwardRate(d.market, d.op.days))],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-sm" style={{ color: "var(--mut)" }}>{k}</dt>
                  <dd className="num mt-1 text-lg">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="panel p-5 sm:p-7">
            <LineChart
              title="Resultado según el tipo de cambio al liquidar"
              series={[
                { name: "Sin cobertura", color: "var(--bare)", points: line(bare.mix) },
                ...(same ? [] : [{ name: sel.name, color: "var(--s1)", points: line(sel.mix) }]),
              ]}
              x={{ label: "Tipo de cambio final, MXN/USD", fmt: rate }}
              y={{ label: "MXN frente a la referencia, después de costos", fmt: compact }}
              refs={[{ x: op.ref, label: `Referencia ${rate(op.ref)}` }]}
              density={histogram(r.engine.finals, r.lo, r.hi, 36)}
              height={360}
            />
            <p className="mt-3 text-sm" style={{ color: "var(--mut)" }}>
              Las barras muestran con qué frecuencia aparece cada tipo de cambio en 3,000 escenarios simulados. La línea de futuros no incluye el riesgo de base; la tabla sí.
            </p>
          </div>

          <div className="panel">
            <div className="p-5 pb-3 sm:px-7 sm:pt-6">
              <h2 className="text-lg font-semibold">Compara estrategias</h2>
              <p className="mt-1 text-sm" style={{ color: "var(--mut)" }}>Elige una para verla en la gráfica. Importes en MXN.</p>
            </div>
            <div className="scroll-x px-1 pb-2 sm:px-3">
              <table className="tbl min-w-[46rem]">
                <thead>
                  <tr>
                    <th>Estrategia</th>
                    <th className="r">Costo</th>
                    <th className="r">Margen</th>
                    <th className="r">Pérdida media</th>
                    <th className="r">CVaR {pct(policy.alpha, 1)}</th>
                    <th>Política</th>
                  </tr>
                </thead>
                <tbody>
                  {r.rows.map((q) => (
                    <tr key={q.id} style={q.id === sel.id ? { background: "var(--sunken)" } : undefined}>
                      <th scope="row">
                        <label className="flex gap-3">
                          <input type="radio" name="estrategia" className="mt-1 size-4 accent-[var(--act)]" checked={q.id === sel.id} onChange={() => setPicked(q.id)} />
                          <span>
                            {q.name}
                            <span className="block max-w-[30ch] text-sm font-normal" style={{ color: "var(--mut)" }}>
                              {q.note}{q.contracts ? ` ${q.contracts} contratos.` : ""}
                            </span>
                          </span>
                        </label>
                      </th>
                      <td className="num r">{fmt(q.e.cost)}</td>
                      <td className="num r">{fmt(q.e.margin)}</td>
                      <td className="num r">{fmt(q.e.expectedLoss)}</td>
                      <td className="num r">{fmt(q.e.cvar)}</td>
                      <td>{q.breaks.length ? <span className="tag !whitespace-normal" data-tone="bad">{q.breaks.join(". ")}</span> : <span className="tag" data-tone="good">Cumple</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t px-5 py-4 text-sm sm:px-7" style={{ borderColor: "var(--line)", color: "var(--mut)" }}>
              Una cifra negativa es ganancia. Se evaluaron {r.opt.evaluated} mezclas y se descartaron {r.opt.rejected} por romper un límite.
            </p>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <div className="panel p-5 sm:p-7">
              <h2 className="text-lg font-semibold">¿Y si el modelo se equivoca?</h2>
              <p className="mt-1 text-sm" style={{ color: "var(--mut)" }}>
                La mezcla propuesta se elige por su peor resultado entre cinco versiones del mercado. CVaR en MXN.
              </p>
              <table className="tbl mt-3">
                <tbody>
                  {r.opt.byDistribution.map((b) => (
                    <tr key={b.name}><th scope="row" className="!pl-0 !font-normal">{b.name}</th><td className="num r !pr-0">{fmt(b.cvar)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="panel p-5 sm:p-7">
              <h2 className="text-lg font-semibold">Si el dólar termina en…</h2>
              <p className="mt-1 text-sm" style={{ color: "var(--mut)" }}>Cambio de valor sin cobertura, solo por el tipo de cambio.</p>
              <table className="tbl mt-3">
                <tbody>
                  {[-0.18, -0.13, -0.05, 0.05, 0.13].map((s) => {
                    const f = op.ref > 10 ? Math.round(op.ref * (1 + s) * 2) / 2 : op.ref * (1 + s);
                    const v = -adverseMove(op.side, op.amount, op.ref, f);
                    return (
                      <tr key={s}><th scope="row" className="num !pl-0 !font-normal">{rate(f)}</th><td className="num r">{v > 0 ? "+" : ""}{fmt(v)}</td>
                        <td className="!pr-0"><span className="tag" data-tone={v < 0 ? "bad" : "good"}>{v < 0 ? "Pierdes" : "Ganas"}</span></td></tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
