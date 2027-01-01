"use client";

import { useState } from "react";
import type { ShieldInput, ShieldResult } from "@/lib/shield";
import { compact, fmt, mxn, pct, rate } from "@/shared/quant/format";
import { Info, Origin } from "../Source";

const REGIMES = ["Calma", "Volatilidad alta", "Estrés"];

export function StepRisk({ input, result, onNext }: { input: ShieldInput; result: ShieldResult; onNext: () => void }) {
  const exp = input.side === "exportador";
  const profit = result.notional * input.margin;
  const bare = result.alternatives[0].numbers!.scenarios;
  const k = result.risk;
  const share = (v: number) => (v <= 0 ? "Tu margen queda intacto." : v >= profit ? "Borra tu margen completo." : `Consume ${pct(v / profit)} de tu margen.`);
  return (
    <div>
      <div className="grid items-end gap-x-14 gap-y-4 lg:grid-cols-2">
        <h2 className="h2">En 1 de cada 20 escenarios pierdes <span className="whitespace-nowrap">{mxn(Math.max(0, k.var95))}</span> o más</h2>
        <p className="text-lg" style={{ color: "var(--mut)" }}>{share(k.var95)} Tu ganancia esperada en esta operación es de {mxn(profit)}.</p>
      </div>

      <div className="src mt-9 p-5 sm:p-8" data-kind="simulado">
        <div className="flex flex-wrap justify-between gap-3"><Origin kind="simulado" /><span className="text-sm" style={{ color: "var(--mut)" }}>{fmt(k.paths)} trayectorias a {input.days} días. Supuestos, no datos de mercado.</span></div>
        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <Distribution result={result} />
          <div className="panel p-5 sm:p-6">
            <h3 className="text-lg font-semibold">Escenarios para pensar</h3>
            <p className="text-sm" style={{ color: "var(--mut)" }}>Ilustrativos, no pronósticos.</p>
            <ul className="mt-3">
              {result.scenarios.map((r, i) => (
                <li key={i} className="grid grid-cols-[4.2rem_minmax(0,1fr)] gap-x-3 border-t py-3 first:border-t-0" style={{ borderColor: "var(--line)" }}>
                  <span className="num text-lg">{rate(r)}</span>
                  <span><span className="num" style={{ color: bare[i] > 0 ? "var(--bad-ink)" : undefined }}>{bare[i] > 0 ? `${mxn(bare[i])} ${exp ? "menos" : "más"}` : "Sin cambio"}</span><br /><span className="text-sm" style={{ color: "var(--mut)" }}>{share(bare[i])}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <h3 className="mt-9 text-xl font-semibold">Motor cuantitativo</h3>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <dl className="panel p-5">
            {([
              ["VaR 95%", mxn(k.var95), `Pérdida que no se rebasa en 95% de las trayectorias, a ${input.days} días, en pesos.`],
              ["CVaR 95%", mxn(k.cvar95), "Pérdida media en el 5% peor de las trayectorias."],
              ["Probabilidad de perder", pct(k.probAdverse), "Trayectorias en que terminas peor que tu referencia."],
              ["Rango central de 90%", `${rate(k.range[0])} – ${rate(k.range[1])}`, "Tipos de cambio finales entre los percentiles 5 y 95."],
              ["Riesgo de base", mxn(k.basis), "Desvío típico si el instrumento no replica exactamente tu exposición. Aplica a futuros."],
            ] as const).map(([a, b, f]) => <div key={a} className="flex items-baseline justify-between gap-3 border-b py-2.5 last:border-b-0" style={{ borderColor: "var(--line)" }}><dt className="flex items-center">{a}<Info about={a}>{f}</Info></dt><dd className="num text-right">{b}</dd></div>)}
          </dl>
          <div className="panel p-5">
            <h4 className="flex items-center font-semibold">Régimen del mercado<Info about="el régimen del mercado">Probabilidad de estar en cada estado según un modelo de Markov oculto (HMM). Es una probabilidad, no una etiqueta segura.</Info></h4>
            <ul className="mt-3 grid gap-3">
              {REGIMES.map((r, i) => <li key={r}><span className="flex justify-between gap-3"><span>{r}</span><span className="num">{pct(result.regime.probabilities[i], 1)}</span></span><i className="mt-1 block h-2 rounded-r-[4px]" style={{ width: `max(2px, ${result.regime.probabilities[i] * 100}%)`, background: "var(--ink)" }} aria-hidden="true" /></li>)}
            </ul>
            <h5 className="mt-5 text-sm font-semibold">Si hoy es…, mañana será…</h5>
            <table className="num mt-2 w-full text-sm"><thead><tr style={{ color: "var(--mut)" }}><th /><th className="p-1 text-right font-normal">Calma</th><th className="p-1 text-right font-normal">Alta</th><th className="p-1 text-right font-normal">Estrés</th></tr></thead>
              <tbody>{result.regime.transition.map((row, i) => <tr key={i}><th scope="row" className="py-1 text-left font-normal" style={{ fontFamily: "var(--font-archivo)" }}>{["Calma", "Alta", "Estrés"][i]}</th>{row.map((v, j) => <td key={j} className="p-1 text-right">{pct(v)}</td>)}</tr>)}</tbody></table>
          </div>
          <div className="panel p-5">
            <h4 className="flex items-center font-semibold">Volatilidad anual estimada<Info about="la volatilidad anual">Tres modelos sobre la misma serie. El error se mide en días que el modelo no vio: menor es mejor.</Info></h4>
            <table className="mt-3 w-full"><thead><tr className="text-sm" style={{ color: "var(--mut)" }}><th className="py-1 text-left font-normal">Modelo</th><th className="text-right font-normal">Volatilidad</th><th className="text-right font-normal">Error</th></tr></thead>
              <tbody>{[...result.volatility].sort((a, b) => a.error - b.error).map((v, i) => <tr key={v.model} className="border-t" style={{ borderColor: "var(--line)" }}><th scope="row" className="py-2.5 text-left font-normal">{v.model}{i === 0 && <span className="block text-sm" style={{ color: "var(--mut)" }}>Menor error</span>}</th><td className="num text-right">{pct(v.annual, 1)}</td><td className="num text-right">{fmt(v.error, 2)}</td></tr>)}</tbody></table>
            <p className="mt-5 text-sm" style={{ color: "var(--mut)" }}>Calidad de datos: serie sintética de {fmt(result.regime.days)} días. Sin fecha de calibración con mercado, porque no hay fuente conectada.</p>
          </div>
        </div>
      </div>
      <button type="button" className="btn mt-8 w-full sm:w-auto" onClick={onNext}>Comparar alternativas</button>
    </div>
  );
}

function Distribution({ result }: { result: ShieldResult }) {
  const [hover, setHover] = useState<number | null>(null);
  const h = result.risk.histogram;
  const top = Math.max(...h.map((b) => b.share));
  const lo = h[0].from;
  const hi = h[h.length - 1].to;
  const x = (v: number) => `${Math.min(100, Math.max(0, ((v - lo) / (hi - lo)) * 100))}%`;
  const b = hover === null ? null : h[hover];
  return (
    <figure className="panel p-5 sm:p-6">
      <figcaption className="text-lg font-semibold">Qué puede pasar al vencimiento</figcaption>
      <p className="min-h-[3em] text-sm sm:min-h-[1.5em]" style={{ color: "var(--mut)" }} aria-live="polite">{b ? <>Entre {mxn(-b.to)} y {mxn(-b.from)}: <span className="num">{pct(b.share, 1)}</span> de las trayectorias</> : "Cada barra es un rango de resultados. Apunta o toca para ver cuántas trayectorias caen ahí."}</p>
      <div className="relative mt-8" onPointerLeave={() => setHover(null)}>
        <span className="num absolute -top-6 text-xs whitespace-nowrap" style={{ left: x(result.risk.var95), transform: "translateX(-50%)", color: "var(--bad-ink)" }}>VaR 95%</span>
        <i className="absolute -top-1 bottom-7 w-px" style={{ left: x(result.risk.var95), background: "var(--bad)" }} aria-hidden="true" />
        <div className="flex h-52 items-end gap-[2px]" aria-hidden="true">
          {h.map((q, i) => <span key={i} className="flex h-full flex-1 items-end" onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)}><i className="block w-full rounded-t-[3px]" style={{ height: `${(q.share / top) * 100}%`, background: (q.from + q.to) / 2 > 0 ? "var(--bad)" : "var(--good)", opacity: hover === null || hover === i ? 1 : 0.45 }} /></span>)}
        </div>
        <div className="relative mt-2 h-5 border-t text-xs" style={{ borderColor: "var(--strong)", color: "var(--mut)" }}>
          <span className="num absolute left-0 pt-1">+{compact(-lo)}</span><span className="num absolute pt-1" style={{ left: x(0), transform: "translateX(-50%)" }}>0</span><span className="num absolute right-0 pt-1">{compact(-hi)}</span>
        </div>
      </div>
      <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm"><span className="inline-flex items-center gap-2"><i className="size-3 rounded-[2px]" style={{ background: "var(--good)" }} />Ganas frente a tu referencia</span><span className="inline-flex items-center gap-2"><i className="size-3 rounded-[2px]" style={{ background: "var(--bad)" }} />Pierdes</span><span style={{ color: "var(--mut)" }}>En MXN</span></p>
    </figure>
  );
}
