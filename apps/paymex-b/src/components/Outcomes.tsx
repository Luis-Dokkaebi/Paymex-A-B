"use client";

import { useState } from "react";
import type { Side } from "@/shared/quant/fx";
import { Segmented } from "@/shared/ui/Controls";

type Cell = [string, "good" | "warn" | "bad"];
const DATA: Record<Side, { name: string; cost: string; up: Cell; flat: Cell; down: Cell }[]> = {
  exportador: [
    { name: "Sin protección", cost: "Nada hoy", up: ["Recibes más pesos", "good"], flat: ["Recibes lo esperado", "good"], down: ["Recibes menos pesos", "bad"] },
    { name: "Forward", cost: "Va dentro del tipo pactado", up: ["Recibes lo pactado y no ganas el alza", "warn"], flat: ["Recibes lo pactado", "good"], down: ["Recibes lo pactado", "good"] },
    { name: "Opción", cost: "Prima por adelantado", up: ["Recibes más, menos la prima", "good"], flat: ["Pierdes la prima", "warn"], down: ["Recibes al menos el piso, menos la prima", "good"] },
    { name: "Indemnización por índice", cost: "Precio contractual", up: ["Recibes más, menos el precio", "good"], flat: ["Pierdes el precio", "warn"], down: ["Te pagan la diferencia hasta el límite", "good"] },
  ],
  importador: [
    { name: "Sin protección", cost: "Nada hoy", up: ["Pagas más pesos", "bad"], flat: ["Pagas lo esperado", "good"], down: ["Pagas menos pesos", "good"] },
    { name: "Forward", cost: "Va dentro del tipo pactado", up: ["Pagas lo pactado", "good"], flat: ["Pagas lo pactado", "good"], down: ["Pagas lo pactado y no ganas la baja", "warn"] },
    { name: "Opción", cost: "Prima por adelantado", up: ["Pagas como máximo el techo, más la prima", "good"], flat: ["Pierdes la prima", "warn"], down: ["Pagas menos, más la prima", "good"] },
    { name: "Indemnización por índice", cost: "Precio contractual", up: ["Te pagan la diferencia hasta el límite", "good"], flat: ["Pierdes el precio", "warn"], down: ["Pagas menos, más el precio", "good"] },
  ],
};

export function Outcomes() {
  const [side, setSide] = useState<Side>("exportador");
  return (
    <section className="wrap mt-24">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h2 className="wide max-w-[24ch] text-[clamp(1.6rem,3.2vw,2.4rem)] font-semibold leading-[1.1]">Qué pasa si el dólar sube, baja o se queda igual</h2>
          <p className="mt-3 max-w-[60ch] text-lg" style={{ color: "var(--mut)" }}>Ninguna opción gana siempre. Cada una cambia qué parte del riesgo conservas.</p>
        </div>
        <div className="w-full sm:w-[17rem]">
          <Segmented hideLabel label="Ver como" value={side} onChange={setSide} options={[{ value: "exportador", label: "Exportador" }, { value: "importador", label: "Importador" }]} />
        </div>
      </div>
      <div className="scroll-x mt-6">
        <table className="tbl min-w-[52rem]">
          <thead><tr><th className="!pl-0">Alternativa</th><th>Qué pagas</th><th>El dólar sube</th><th>Se queda igual</th><th>El dólar baja</th></tr></thead>
          <tbody>
            {DATA[side].map((r) => (
              <tr key={r.name}>
                <th scope="row" className="!pl-0 font-semibold">{r.name}</th>
                <td style={{ color: "var(--mut)" }}>{r.cost}</td>
                {[r.up, r.flat, r.down].map(([t, tone], i) => <td key={i}><span className="tag !items-start !whitespace-normal !bg-transparent !p-0 !text-[0.9375rem] !font-normal before:mt-[0.45em]" data-tone={tone}>{t}</span></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
