"use client";

import { useMemo, useRef, useState } from "react";
import { backtest, parseSeries } from "@/shared/quant/backtest";
import { DEMO_COSTS } from "@/shared/quant/hedge";
import { compareVolatility, filterRegimes, returnsOf, syntheticSeries } from "@/shared/quant/volatility";
import { REGIMES } from "@/shared/quant/scenarios";
import { fmt, pct, rate } from "@/shared/quant/format";
import { LineChart } from "@/shared/ui/Chart";
import { Segmented } from "@/shared/ui/Controls";
import { useDesk } from "./Desk";

const INVENTORY: [string, string, string][] = [
  ["Simulación con cambio de régimen y saltos", "Implementado", "Media centrada en el forward. Parámetros supuestos."],
  ["Filtro de Markov oculto (3 estados)", "Implementado", "Matriz de transición fija; falta estimarla con datos reales."],
  ["EWMA, GARCH(1,1) y HAR", "Implementado", "HAR usa rendimientos diarios al cuadrado, no varianza intradía."],
  ["Garman-Kohlhagen", "Implementado", "Volatilidad plana: no modela sonrisa ni superficie."],
  ["CVaR y optimización robusta", "Implementado", "Búsqueda en malla de 10%. Cinco distribuciones."],
  ["Stackelberg", "Implementado", "Forma cerrada con un solo cliente representativo."],
  ["Rough Bergomi", "En investigación", "Necesita datos intradía y superficie de opciones."],
  ["Control predictivo (MPC) y HJB", "En investigación", "Hoy la mezcla se decide una vez, no se recalcula en el camino."],
  ["Juegos de Nash, bayesianos y diferenciales", "En investigación", "Faltan datos de contrapartes y de incidentes."],
];

export function Models() {
  const { op, setOp, market } = useDesk();
  const [own, setOwn] = useState<{ name: string; prices: number[] } | null>(null);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const prices = useMemo(() => own?.prices ?? syntheticSeries(1000, 19.6, 0.12, 7).prices, [own]);
  const r = useMemo(() => {
    const ret = returnsOf(prices);
    const annual = Math.sqrt((ret.reduce((a, x) => a + x * x, 0) / ret.length) * 365);
    return { probs: filterRegimes(ret, annual), vol: compareVolatility(ret), annual };
  }, [prices]);
  const bt = useMemo(
    () => backtest(prices, { side: op.side, days: op.days, rLocal: market.rLocal, rForeign: market.rForeign, costs: DEMO_COSTS }),
    [prices, op.side, op.days, market.rLocal, market.rForeign],
  );
  const from = Math.max(0, r.probs.length - 250);
  const best = Math.min(...r.vol.scores.map((s) => s.qlike));

  async function load(f?: File) {
    if (!f) return;
    if (f.size > 2_000_000) return setError("El archivo pesa más de 2 MB.");
    const p = parseSeries(await f.text());
    if (p.error) return setError(p.error);
    setError("");
    setOwn({ name: f.name, prices: p.prices.slice(-4000) });
  }

  return (
    <div className="wrap pb-20 pt-10 lg:pt-14">
      <h1 className="wide max-w-[26ch] text-[clamp(1.8rem,3.8vw,2.8rem)] font-semibold leading-[1.1]">Prueba el motor contra tu propio historial</h1>
      <p className="mt-4 max-w-[66ch] text-lg leading-relaxed" style={{ color: "var(--mut)" }}>
        Carga un CSV con fecha y tipo de cambio diario. Se procesa en tu navegador y no se envía a ningún servidor. Sin archivo, verás una serie inventada.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <input ref={input} type="file" accept=".csv,.txt,text/csv,text/plain" className="sr-only" aria-label="Archivo CSV" tabIndex={-1} onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ""; }} />
        <button className="btn" onClick={() => input.current?.click()}>Cargar CSV</button>
        {own && <button className="btn btn-2" onClick={() => setOwn(null)}>Usar serie inventada</button>}
        <span className="tag" data-tone={own ? "good" : "warn"}>{own ? `${own.name}: ${fmt(own.prices.length)} días` : "Serie inventada: 1,000 días"}</span>
      </div>
      {error && <p role="alert" className="mt-3" style={{ color: "var(--bad-ink)" }}>{error} Usa una fila por día: 2026-01-02,19.60</p>}

      <section className="panel mt-8">
        <div className="flex flex-wrap items-end justify-between gap-4 p-5 sm:p-7 sm:pb-3">
          <div className="max-w-[60ch]">
            <h2 className="text-lg font-semibold">Backtest por estrategia</h2>
            <p className="mt-1 text-sm" style={{ color: "var(--mut)" }}>
              Abre una operación cada 5 días y la liquida al vencer. La volatilidad solo usa días anteriores a la apertura. Resultados como porcentaje del valor de referencia.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Segmented hideLabel label="Operación" value={op.side} onChange={(side) => setOp({ side })} options={[{ value: "exportador", label: "Cobro" }, { value: "importador", label: "Pago" }]} />
            <Segmented hideLabel label="Plazo" value={op.days} onChange={(days) => setOp({ days })} options={[30, 60, 90].map((v) => ({ value: v, label: `${v} d` }))} />
          </div>
        </div>
        <div className="scroll-x px-1 pb-2 sm:px-3">
          <table className="tbl min-w-[36rem]">
            <thead><tr><th>Estrategia</th><th className="r">Operaciones</th><th className="r">Pérdida media</th><th className="r">CVaR 95%</th><th className="r">Peor caso</th></tr></thead>
            <tbody>{bt.map((b) => <tr key={b.id}><th scope="row">{b.name}</th><td className="num r">{b.trades}</td><td className="num r">{pct(b.meanLoss, 2)}</td><td className="num r">{pct(b.cvar, 2)}</td><td className="num r">{pct(b.worst, 2)}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="border-t px-5 py-4 text-sm sm:px-7" style={{ borderColor: "var(--line)", color: "var(--mut)" }}>
          Negativo es ganancia. Las operaciones se traslapan, así que no son muestras independientes. Las tasas se mantienen fijas y los futuros no incluyen riesgo de base.
        </p>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="panel min-w-0 p-5 sm:p-7">
          <LineChart
            title="Probabilidad de cada régimen"
            series={REGIMES.map((n, j) => ({ name: n[0].toUpperCase() + n.slice(1), color: `var(--s${j + 1})`, points: r.probs.slice(from).map((p, i) => [from + i + 1, p[j]] as [number, number]) }))}
            x={{ label: "Día de la serie (últimos 250)", fmt: (v) => fmt(v) }}
            y={{ label: "Estimada solo con datos hasta ese día", fmt: (v) => pct(v), domain: [0, 1] }}
            height={280}
          />
        </section>
        <section className="panel min-w-0 p-5 sm:p-7">
          <LineChart
            title="Tipo de cambio usado"
            series={[{ name: "Tipo de cambio", color: "var(--s1)", points: prices.slice(-250).map((p, i, a) => [prices.length - a.length + i + 1, p] as [number, number]) }]}
            x={{ label: "Día de la serie (últimos 250)", fmt: (v) => fmt(v) }}
            y={{ label: own ? "MXN/USD, archivo cargado" : "MXN/USD, serie inventada", fmt: rate, domain: [Math.min(...prices.slice(-250)) * 0.99, Math.max(...prices.slice(-250)) * 1.01] }}
            height={280}
          />
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="panel p-5 sm:p-7">
          <h2 className="text-lg font-semibold">¿Qué modelo pronostica mejor la volatilidad?</h2>
          <p className="mt-1 text-sm" style={{ color: "var(--mut)" }}>Ajuste con los primeros {fmt(r.vol.split)} días, calificación con el resto. Menor error (QLIKE) es mejor.</p>
          <table className="tbl mt-3">
            <thead><tr><th className="!pl-0">Modelo</th><th className="r">Error</th><th className="r !pr-0">Siguiente día, anual</th></tr></thead>
            <tbody>{r.vol.scores.map((s) => <tr key={s.model}><th scope="row" className="!pl-0">{s.model}{s.qlike === best && <span className="tag ml-2" data-tone="good">Mejor</span>}</th><td className="num r">{fmt(s.qlike, 3)}</td><td className="num r !pr-0">{pct(s.next, 1)}</td></tr>)}</tbody>
          </table>
        </section>
        <section className="panel">
          <div className="p-5 pb-2 sm:px-7 sm:pt-7"><h2 className="text-lg font-semibold">Inventario de modelos</h2></div>
          <div className="scroll-x px-1 pb-3 sm:px-3">
            <table className="tbl min-w-[34rem]">
              <thead><tr><th>Modelo</th><th>Estado</th><th>Límite conocido</th></tr></thead>
              <tbody>{INVENTORY.map(([a, b, c]) => <tr key={a}><th scope="row">{a}</th><td><span className="tag" data-tone={b === "Implementado" ? "good" : "warn"}>{b}</span></td><td style={{ color: "var(--mut)" }}>{c}</td></tr>)}</tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
