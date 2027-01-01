"use client";

import { useEffect, useMemo, useState } from "react";
import { COLS, ROWS, solve, type Equilibrium } from "@/lib/game";
import type { Matrix, ShieldResult } from "@/lib/shield";
import { fmt, pct } from "@/shared/quant/format";
import { Segmented } from "@/shared/ui/Controls";
import { Info, Origin } from "../Source";

const clone = (m: Matrix): Matrix => m.map((r) => r.map((c) => [c[0], c[1]]));
const k = (v: number) => `MXN ${fmt(v * 1000)}`;

function explain(eq: Equilibrium[], many: boolean, edited: boolean): string {
  if (!eq.length) return "Con estos pagos no encontramos un equilibrio en esta matriz. Revisa los números.";
  const e = eq[0];
  if (e.type === "mixto") return `No hay un punto fijo: cada quien gana cambiando cuando el otro se queda quieto. El equilibrio es mezclar: el cliente alterna entre «${ROWS[e.rows[0]].toLowerCase()}» (${pct(e.p)}) y «${ROWS[e.rows[1]].toLowerCase()}» (${pct(1 - e.p)}), y el proveedor pone precio ajustado ${pct(e.q)} de las veces.`;
  const base = `Te conviene «${ROWS[e.row].toLowerCase()}» y al proveedor le conviene «${COLS[e.col].toLowerCase()}». Ninguno mejora si cambia solo.`;
  const tail = eq.length > 1 ? ` Hay ${eq.length} equilibrios posibles: no hay una única respuesta.` : "";
  if (edited) return base + tail;
  return base + (many ? " Como compite con otros, subir el precio le haría perder la operación." : " Como es el único que cotiza, sabe que pagarás más antes que quedarte sin cobertura.") + tail;
}

/** Matriz de pagos didáctica: se edita y el equilibrio se recalcula al momento. */
export function GamePanel({ game }: { game: ShieldResult["game"] }) {
  const [many, setMany] = useState(false);
  const source = many ? game.many : game.one;
  const [m, setM] = useState<Matrix>(() => clone(source));
  const key = JSON.stringify(source);
  useEffect(() => setM(clone(JSON.parse(key) as Matrix)), [key]);
  const edited = JSON.stringify(m) !== key;
  const eq = useMemo(() => solve(m), [m]);
  const at = (i: number, j: number) => eq.some((e) => e.type === "puro" && e.row === i && e.col === j);
  const put = (i: number, j: number, p: 0 | 1, v: number) => setM((old) => old.map((r, a) => r.map((c, b) => (a === i && b === j ? ((p ? [c[0], v] : [v, c[1]]) as [number, number]) : c))));
  const pure = eq[0]?.type === "puro" ? eq[0] : null;
  return (
    <section className="mt-16" aria-labelledby="juego">
      <div className="grid items-end gap-x-14 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <h3 id="juego" className="h2">Por qué conviene pedir más de una cotización</h3>
        <p className="text-lg" style={{ color: "var(--mut)" }}>Tú quieres estabilidad al menor costo. El proveedor quiere cobrar lo suficiente por asumir el riesgo. La teoría de juegos busca el punto donde ninguno gana con cambiar solo. No predice el dólar.</p>
      </div>
      <div className="src mt-7 p-5 sm:p-8" data-kind="simulado">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <Origin kind="simulado" />
          <div className="w-full sm:w-80"><Segmented label="¿Cuántos proveedores cotizan?" value={many ? 1 : 0} onChange={(v) => setMany(v === 1)} options={[{ value: 0, label: "Uno" }, { value: 1, label: "Varios" }]} /></div>
        </div>
        <div className="panel mt-5 p-3 sm:p-6">
          <table className="w-full border-separate" style={{ borderSpacing: 4 }}>
            <caption className="mb-3 text-left text-sm" style={{ color: "var(--mut)" }}>Pagos en miles de MXN. Arriba el tuyo, en el 5% peor de los casos; abajo el del proveedor. Cámbialos y mira qué pasa.</caption>
            <thead><tr><th className="w-[22%]"><span className="sr-only">Cliente</span></th>{COLS.map((c) => <th key={c} className="p-2 text-left text-sm font-semibold sm:text-base">{c}</th>)}</tr></thead>
            <tbody>
              {ROWS.map((r, i) => (
                <tr key={r}>
                  <th scope="row" className="p-1 text-left text-sm font-semibold sm:p-2 sm:text-base">{r}</th>
                  {COLS.map((c, j) => (
                    <td key={c} className="rounded-lg p-2 align-top sm:p-3" style={at(i, j) ? { background: "var(--ink)", color: "#fff" } : { background: "var(--sunken)" }}>
                      {([0, 1] as const).map((p) => (
                        <label key={p} className="grid items-center gap-x-3 text-xs sm:grid-cols-[5.5rem_minmax(0,1fr)] sm:text-sm">
                          <span className="opacity-80">{p ? "Proveedor" : "Tú"}</span>
                          <input type="number" step={10} className="num mb-1 h-9 w-full min-w-0 rounded-md border bg-transparent px-2 text-sm sm:text-base" style={{ borderColor: at(i, j) ? "#5d6b65" : "var(--strong)" }} aria-label={`Pago ${p ? "del proveedor" : "tuyo"}: ${r.toLowerCase()}, ${c.toLowerCase()}`} value={m[i][j][p]} onChange={(e) => { const v = e.target.valueAsNumber; if (Number.isFinite(v) && Math.abs(v) <= 1e9) put(i, j, p, v); }} />
                        </label>
                      ))}
                      {at(i, j) && <b className="text-sm font-semibold">Equilibrio</b>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-5 grid gap-x-10 gap-y-4 border-t pt-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" style={{ borderColor: "var(--line)" }}>
            <p className="text-lg leading-relaxed" aria-live="polite">{explain(eq, many, edited)}</p>
            <div className="text-sm" style={{ color: "var(--mut)" }}>
              {pure && <p>Aguanta cambios de hasta <span className="num" style={{ color: "var(--ink)" }}>{k(pure.margin)}</span> por pago <Info about="la sensibilidad del equilibrio">Lo mínimo que tendría que cambiar un pago para que alguno prefiera otra decisión.</Info></p>}
              <p className="mt-1">Supuestos: dos jugadores, información completa, una sola ronda y cobertura con opción.</p>
              {edited && <button type="button" className="btn btn-2 mt-3" onClick={() => setM(clone(source))}>Volver a los pagos del modelo</button>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
