"use client";

import { useState } from "react";
import { ASSUMED, REPORTED } from "@/lib/metrics";
import { compound, requiredAdds } from "@/lib/unit";
import { fmt, pct } from "@/shared/quant/format";
import { Slider } from "@/shared/ui/Controls";
import { Origin } from "./Source";

const months = (v: number) => `${v} ${v === 1 ? "mes" : "meses"}`;

export function Simulators() {
  const [keep, setKeep] = useState<number>(ASSUMED.monthlyRetention);
  const [n, setN] = useState<number>(ASSUMED.months);
  const [target, setTarget] = useState<number>(ASSUMED.target);
  const [close, setClose] = useState<number>(ASSUMED.proposalToClient);
  const c = compound(REPORTED.clients, keep, n);
  const g = requiredAdds(REPORTED.clients, target, keep, n);
  const range = c.low === c.high ? fmt(c.low) : `${c.low}–${c.high}`;
  return (
    <section className="wrap my-24" aria-labelledby="simular">
      <h2 id="simular" className="h2">Una pérdida pequeña cada mes se acumula</h2>
      <p className="mt-4 max-w-[66ch] text-lg" style={{ color: "var(--mut)" }}>Ejemplo didáctico con una cohorte imaginaria de 52 clientes que pagan. No describe a los clientes de Pay Mex.</p>
      <div className="src mt-8 p-5 sm:p-8" data-kind="simulado">
        <Origin kind="simulado" />
        <div className="panel mt-5 grid gap-x-10 gap-y-5 p-5 md:grid-cols-2">
          <Slider label="Clientes que se conservan cada mes" value={keep} min={0.8} max={1} step={0.01} onChange={setKeep} format={(v) => pct(v)} />
          <Slider label="Tiempo" value={n} min={1} max={12} step={1} onChange={setN} format={months} />
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="panel p-5 sm:p-6">
            <h3 className="text-lg font-semibold">Sin clientes nuevos</h3>
            <p className="mt-1" aria-live="polite"><span className="num text-4xl">{range}</span> de {REPORTED.clients} seguirían después de {months(n)}</p>
            <div className="mt-5 grid grid-cols-[repeat(13,minmax(0,1fr))] gap-1.5" aria-hidden="true">
              {Array.from({ length: REPORTED.clients }, (_, i) => <i key={i} className="aspect-square rounded-full" style={i < c.low ? { background: "var(--ink)" } : i < c.high ? { background: "linear-gradient(90deg, var(--ink) 50%, transparent 50%)", border: "1.5px solid var(--ink)" } : { border: "1.5px solid var(--strong)" }} />)}
            </div>
            <p className="mt-4 text-sm" style={{ color: "var(--mut)" }}><span className="num">{pct(keep)}</span> cada mes durante {months(n)} = <span className="num">{pct(c.rate, 1)}</span>, equivalente a <span className="num">{fmt(c.equivalent, 1)}</span> clientes.</p>
          </div>
          <div className="panel p-5 sm:p-6" id="crecer">
            <h3 className="text-lg font-semibold">Con clientes nuevos</h3>
            <p className="mt-1" aria-live="polite"><span className="num text-4xl">{g.total}</span> {g.total === 1 ? "alta" : "altas"} en {months(n)} para llegar a {target}</p>
            <div className="mt-5 grid gap-4">
              <Slider label="Meta de clientes" value={target} min={52} max={90} step={1} onChange={setTarget} format={(v) => fmt(v)} hint="El objetivo propuesto es de 65 a 75." />
              <Slider label="Propuestas que se vuelven cliente" value={close} min={0.05} max={0.5} step={0.01} onChange={setClose} format={(v) => pct(v)} hint="Hipótesis de prueba: 15% a 25%." />
            </div>
            <p className="mt-4 text-sm" style={{ color: "var(--mut)" }}>Son unas <span className="num">{fmt(g.perMonth, 1)}</span> altas y <span className="num">{fmt(g.perMonth / close, 0)}</span> propuestas al mes. De {g.total} altas, entre <span className="num">{Math.round(g.total * 0.15)}</span> y <span className="num">{Math.round(g.total * 0.25)}</span> vendrían por referencia si se cumple el objetivo de 15%–25%.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
