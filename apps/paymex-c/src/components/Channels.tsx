"use client";

import { useState } from "react";
import { blended, channelCac, CHANNELS, emptyRow, evidence, type Field } from "@/lib/channels";
import { useStore } from "@/lib/store";
import type { Maybe } from "@/lib/unit";
import { fmt, money } from "@/shared/quant/format";
import { MaybeField } from "./MaybeField";
import { Info, Origin } from "./Source";

const INPUTS: { f: Field; label: string; prefix?: string; suffix?: string; integer?: boolean; max?: number }[] = [
  { f: "prospects", label: "Prospectos", integer: true },
  { f: "meetings", label: "Reuniones", integer: true },
  { f: "pilots", label: "Pilotos", integer: true },
  { f: "clients", label: "Clientes pagadores", integer: true },
  { f: "cost", label: "Coste de adquisición", prefix: "USD" },
  { f: "cycleDays", label: "Ciclo de venta", suffix: "días", max: 1500 },
  { f: "revenue", label: "Ingreso atribuible", prefix: "USD" },
];

const cell = (v: Maybe, show: (n: number) => string = (n) => fmt(n)) => (v === null ? <span style={{ color: "var(--mut)", fontSize: "0.875rem" }}>Por medir</span> : <span className="num">{show(v)}</span>);
const usd = (v: number) => money(v, "USD");

export function Channels() {
  const { state, save, persisted } = useStore();
  const [id, setId] = useState(CHANNELS[0].id);
  const ch = CHANNELS.find((c) => c.id === id)!;
  const row = state.channels[id];
  const all = blended(CHANNELS.map((c) => state.channels[c.id]));
  return (
    <section className="wrap mt-14" aria-labelledby="tabla">
      <h2 id="tabla" className="text-2xl font-semibold">Comparación de canales</h2>
      <p className="mt-2 max-w-[70ch]" style={{ color: "var(--mut)" }}>Un hueco significa que no hay dato, no que valga cero. El CAC sale solo cuando un canal tiene coste y clientes que pagan.</p>
      <div className="scroll-x mt-6" tabIndex={0} role="region" aria-label="Tabla de canales, se desplaza de lado">
        <table className="tbl min-w-[78rem]">
          <thead><tr>
            <th className="stick w-[15rem]">Canal</th><th className="r">Prospectos</th><th className="r">Reuniones</th><th className="r">Pilotos</th><th className="r">Clientes pagadores</th><th className="r">Coste</th>
            <th className="r">CAC</th><th className="r">Ciclo de venta</th><th className="r">Ingreso atribuible</th><th>Estado de evidencia</th>
          </tr></thead>
          <tbody>
            {CHANNELS.map((c) => {
              const r = state.channels[c.id];
              const e = evidence(r);
              return (
                <tr key={c.id}>
                  <th scope="row" className="stick"><button type="button" className="link text-left font-semibold" onClick={() => { setId(c.id); document.getElementById("capturar")?.scrollIntoView({ block: "center" }); }}>{c.name}</button></th>
                  <td className="r">{cell(r.prospects)}</td><td className="r">{cell(r.meetings)}</td><td className="r">{cell(r.pilots)}</td><td className="r">{cell(r.clients)}</td>
                  <td className="r">{cell(r.cost, usd)}</td><td className="r">{cell(channelCac(r), usd)}</td><td className="r">{cell(r.cycleDays, (n) => `${fmt(n)} días`)}</td><td className="r">{cell(r.revenue, usd)}</td>
                  <td><span className="tag" data-tone={e === "Revisar datos" ? "bad" : e === "Datos parciales" ? "warn" : undefined}>{e}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1" aria-live="polite">
        <span className="flex items-center font-semibold">CAC combinado<Info about="el CAC combinado">Suma de costes ÷ suma de clientes pagadores nuevos, solo con canales que tienen ambos datos.</Info></span>
        {all.cac === null ? <><Origin kind="medir" /><span style={{ color: "var(--mut)" }}>No calculado: falta desglose de costes de adquisición.</span></> : <><span className="num">{usd(all.cac)}</span><span style={{ color: "var(--mut)" }}>con {all.channels} de {CHANNELS.length} canales, según lo que capturaste</span></>}
      </p>

      <div id="capturar" className="mt-10 rounded-xl p-5 sm:p-8" style={{ background: "var(--sunken)" }}>
        <div className="grid gap-x-10 gap-y-4 lg:grid-cols-2">
          <div>
            <label htmlFor="canal" className="field-label">Capturar datos de este canal</label>
            <div className="field"><select id="canal" className="text" value={id} onChange={(e) => setId(e.target.value)}>{CHANNELS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          </div>
          <p className="self-end"><Origin kind="objetivo" /><br />{ch.test}</p>
        </div>
        <div key={id} className="mt-6 grid grid-cols-2 gap-x-5 gap-y-5 lg:grid-cols-4">
          {INPUTS.map(({ f, ...p }) => <MaybeField key={f} {...p} value={row[f]} onChange={(v) => save((s) => ({ ...s, channels: { ...s.channels, [id]: { ...s.channels[id], [f]: v } } }))} />)}
          <div className="self-end"><button type="button" className="btn btn-2 w-full" disabled={evidence(row) === "Por medir"} onClick={() => save((s) => ({ ...s, channels: { ...s.channels, [id]: emptyRow() } }))}>Vaciar canal</button></div>
        </div>
        {evidence(row) === "Revisar datos" && <p className="field-error mt-4">Hay más reuniones, pilotos o clientes que la etapa anterior. Corrige el embudo antes de usar este CAC.</p>}
        {!persisted && <p className="field-error mt-4">Tu navegador no permite guardar. Lo capturado se pierde al recargar.</p>}
      </div>
    </section>
  );
}
