"use client";

import { useState } from "react";
import { ASSUMED, perClientMonthly } from "@/lib/metrics";
import { grossProfit, ltv, payback, ratio, type Maybe } from "@/lib/unit";
import { fmt, money, pct } from "@/shared/quant/format";
import { NumberField, Slider } from "@/shared/ui/Controls";
import { MaybeField } from "./MaybeField";
import { Info, Origin } from "./Source";

const START = Math.round(perClientMonthly);

export function Cac() {
  const [costs, setCosts] = useState<number[]>(ASSUMED.cac.map((c) => c.cac));
  const [revenue, setRevenue] = useState(START);
  const [margin, setMargin] = useState<number>(ASSUMED.grossMargin);
  const [life, setLife] = useState<Maybe>(null);
  const gross = grossProfit(revenue, margin);
  const value = ltv(gross, life);
  const back = costs.map((c) => payback(c, gross));
  const longest = Math.max(1, ...back.map((b) => b ?? 0));
  const none = <span style={{ color: "var(--mut)" }}>Información insuficiente</span>;
  return (
    <div className="src mt-8 p-5 sm:p-8" data-kind="simulado">
      <Origin kind="simulado" />
      <div className="panel mt-5 grid gap-x-8 gap-y-5 p-5 md:grid-cols-3">
        <NumberField label="Ingreso bruto por cliente al mes" prefix="USD" value={revenue} min={1} max={1_000_000} onChange={setRevenue} hint={`Empieza en USD ${START}: pagos reportados ÷ 52 ÷ 6. No es un ingreso recurrente comprobado.`} />
        <Slider label="Margen bruto estimado" value={margin} min={0.05} max={0.95} step={0.05} onChange={setMargin} format={(v) => pct(v)} hint={`Supuesto. Deja USD ${fmt(gross ?? 0)} de margen al mes por cliente.`} />
        <MaybeField label="Vida media del cliente" suffix="meses" max={240} placeholder="Sin historial" value={life} onChange={setLife} hint="Déjala vacía hasta medir retención. Un 95% mensual constante equivaldría a 20 meses." />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {ASSUMED.cac.map((s, i) => {
          const r = ratio(value, costs[i]);
          return (
            <div key={s.id} className="panel p-5">
              <h3 className="text-lg font-semibold">Escenario {s.name.toLowerCase()}</h3>
              <div className="mt-3"><NumberField label="CAC supuesto" prefix="USD" value={costs[i]} min={1} max={1_000_000} onChange={(v) => setCosts((c) => c.map((x, j) => (j === i ? v : x)))} /></div>
              <dl className="mt-5" aria-live="polite">
                <dt className="flex items-center font-medium">Payback<Info about="el payback">CAC ÷ margen bruto mensual por cliente. Meses necesarios para recuperar lo gastado en conseguirlo.</Info></dt>
                <dd><span className="num text-2xl">{fmt(back[i] ?? 0, 1)} meses</span>
                  <i className="mt-2 block h-2 rounded-r-[4px]" style={{ width: `${((back[i] ?? 0) / longest) * 100}%`, background: "var(--ink)" }} aria-hidden="true" /></dd>
                <div className="mt-4 flex items-baseline justify-between gap-3 border-t pt-3" style={{ borderColor: "var(--line)" }}><dt className="flex items-center">LTV<Info about="el LTV">Margen bruto mensual por cliente × vida media en meses. No es fiable sin historial de retención y margen.</Info></dt><dd>{value === null ? none : <span className="num">{money(value, "USD")}</span>}</dd></div>
                <div className="flex items-baseline justify-between gap-3 pt-2"><dt className="flex items-center">LTV/CAC<Info about="LTV/CAC">LTV ÷ CAC. Cuántas veces recupera el margen de un cliente lo que costó conseguirlo.</Info></dt><dd>{r === null ? none : <span className="num">{fmt(r, 1)}×</span>}</dd></div>
              </dl>
            </div>
          );
        })}
      </div>
    </div>
  );
}
