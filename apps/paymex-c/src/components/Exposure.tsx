"use client";

import { useState } from "react";
import { illustrative } from "@/lib/shield";
import { adverseMove, type Side } from "@/shared/quant/fx";
import { mxn, pct, rate } from "@/shared/quant/format";
import { NumberField, Segmented } from "@/shared/ui/Controls";
import { Origin } from "./Source";

const REF = 19;

/** Tarjeta 19.00 → 17.00: cuatro escenarios a la vista; el elegido manda en la cifra grande. */
export function Exposure() {
  const [side, setSide] = useState<Side>("exportador");
  const [amount, setAmount] = useState(1_000_000);
  const [pick, setPick] = useState(2);
  const [margin, setMargin] = useState(15);
  const exp = side === "exportador";
  const rates = illustrative(side, REF);
  const top = amount * Math.max(...rates);
  const loss = adverseMove(side, amount, REF, rates[pick]);
  const profit = amount * REF * (margin / 100);
  return (
    <div className="src p-5 sm:p-8" data-kind="simulado">
      <div className="flex flex-wrap items-center justify-between gap-3"><Origin kind="simulado" /><span className="text-sm" style={{ color: "var(--mut)" }}>No es un pronóstico</span></div>
      <div className="panel mt-5 p-5 sm:p-6">
        <p className="text-lg" aria-live="polite">
          Si el dólar pasa de <span className="num">{rate(REF)}</span> a <span className="num">{rate(rates[pick])}</span>, {loss > 0 ? (exp ? "cobras" : "pagas") : "no cambia nada"}
          {loss > 0 && <><strong className="num my-1 block text-[clamp(2rem,6vw,3.4rem)] leading-tight font-medium" style={{ color: "var(--bad-ink)" }}>{mxn(loss)} {exp ? "menos" : "más"}</strong>
            {profit >= loss ? `Eso consume ${pct(loss / profit)} de tu ganancia.` : `Eso borra tu ganancia completa y te deja perdiendo ${mxn(loss - profit)}.`}</>}
        </p>
        <div className="mt-5 grid gap-1" role="group" aria-label="Escenarios del tipo de cambio al vencimiento">
          {rates.map((r, i) => {
            const v = amount * r;
            const base = amount * REF;
            return (
              <button key={i} type="button" className="choice grid grid-cols-[3.4rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 px-3 py-2.5 sm:grid-cols-[3.4rem_minmax(0,1fr)_9.5rem]" aria-pressed={i === pick} onClick={() => setPick(i)}>
                <span className="num font-medium">{rate(r)}</span>
                <span className="flex h-5" aria-hidden="true">
                  <i style={{ width: `${(Math.min(v, base) / top) * 100}%`, background: "var(--ink)", borderRadius: i ? 0 : "0 4px 4px 0" }} />
                  {i > 0 && <i className={exp ? "gap-lost" : "rounded-r-[4px]"} style={{ width: `${(Math.abs(v - base) / top) * 100}%`, ...(exp ? {} : { background: "var(--bad)", marginLeft: 2 }) }} />}
                </span>
                <span className="num col-start-2 text-sm sm:col-start-3 sm:text-right sm:text-base">{mxn(v)}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="panel mt-4 grid gap-x-6 gap-y-4 p-5 sm:grid-cols-3 sm:p-6">
        <Segmented label="En dólares, tú" value={side} onChange={setSide} options={[{ value: "exportador", label: "Cobras" }, { value: "importador", label: "Pagas" }]} />
        <NumberField label="Monto de la factura" prefix="USD" value={amount} min={1_000} max={100_000_000} onChange={setAmount} />
        <NumberField label="Tu margen" suffix="%" value={margin} min={1} max={90} decimals={1} onChange={setMargin} />
      </div>
      <p className="mt-4 text-sm" style={{ color: "var(--mut)" }}>Antes de costos, impuestos, cobertura y condiciones del contrato.</p>
    </div>
  );
}
