"use client";

import { INFO } from "@/lib/instruments";
import type { InstrumentId, ShieldInput, ShieldResult } from "@/lib/shield";
import { mxn, pct, rate } from "@/shared/quant/format";
import { Segmented, Slider } from "@/shared/ui/Controls";
import { Info, Origin } from "../Source";
import { GamePanel } from "./GamePanel";

export interface Terms { coverage: number; budget: number; upside: boolean; collateral: boolean }

interface Props {
  input: ShieldInput;
  result: ShieldResult;
  terms: Terms;
  onTerms: (t: Terms) => void;
  choice: InstrumentId | null;
  onChoice: (c: InstrumentId) => void;
}

const yes = [{ value: 1, label: "Sí" }, { value: 0, label: "No" }] as const;
/** Resultado neto: rojo si pierdes, verde si ganas. */
const Net = ({ v }: { v: number }) => <span className="num whitespace-nowrap" style={{ color: v > 0.5 ? "var(--bad-ink)" : v < -0.5 ? "var(--good)" : undefined }}>{v < -0.5 ? "+" : v > 0.5 ? "−" : ""}{mxn(Math.abs(v))}</span>;

export function StepCompare({ input, result, terms, onTerms, choice, onChoice }: Props) {
  const best = result.alternatives.find((a) => a.id === result.suggested)!;
  const open = result.alternatives[0].numbers!;
  const worst = result.scenarios.length - 2;
  const none = result.suggested === "nada";
  return (
    <div>
      <div className="grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <div>
          <h2 className="h2">¿Qué estás dispuesto a pagar y a ceder?</h2>
          <p className="mt-4 text-lg" style={{ color: "var(--mut)" }}>Tus límites deciden qué alternativas tienen sentido. Las demás se muestran con el motivo.</p>
        </div>
        <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          <Slider label="Parte que quieres proteger" value={terms.coverage} min={0.1} max={1} step={0.05} onChange={(coverage) => onTerms({ ...terms, coverage })} format={(v) => pct(v)} hint={`Sin proteger: ${mxn(result.notional * (1 - terms.coverage))}.`} />
          <Slider label="Costo máximo que aceptas" value={terms.budget} min={0} max={0.1} step={0.005} onChange={(budget) => onTerms({ ...terms, budget })} format={(v) => pct(v, 1)} hint={`Hasta ${mxn(result.notional * terms.coverage * terms.budget)}.`} />
          <Segmented label="¿Quieres ganar si el dólar se mueve a tu favor?" value={terms.upside ? 1 : 0} onChange={(v) => onTerms({ ...terms, upside: v === 1 })} options={yes} />
          <Segmented label="¿Puedes dejar una garantía?" value={terms.collateral ? 1 : 0} onChange={(v) => onTerms({ ...terms, collateral: v === 1 })} options={yes} />
        </div>
      </div>

      <div className="src mt-10 p-5 sm:p-8" data-kind="simulado">
        <Origin kind="simulado" />
        <div className="panel mt-5 p-5 sm:p-6" aria-live="polite">
          <p className="text-sm" style={{ color: "var(--mut)" }}>Mejor balance con tus límites</p>
          <p className="text-3xl font-semibold">{INFO[best.id].name}</p>
          <p className="mt-2 max-w-[70ch] text-lg">
            {none
              ? "Ninguna alternativa cumple todos tus límites. Sube el presupuesto, acepta ceder parte de la ganancia o decide conservar el riesgo."
              : <>En el 5% peor de los casos, tu resultado pasa de <Net v={open.cvar95} /> a <Net v={best.numbers!.cvar95} />, ya con un costo estimado de <span className="num">{mxn(best.numbers!.cost)}</span>. {INFO[best.id].risk}</>}
          </p>
          <p className="mt-2 text-sm" style={{ color: "var(--mut)" }}>Es una sugerencia para pedir cotización. No es asesoría ni compromete dinero.</p>
        </div>

        <div className="panel scroll-x mt-4" tabIndex={0} role="region" aria-label="Comparación de alternativas, se desplaza de lado">
          <table className="tbl min-w-[66rem]">
            <thead><tr>
              <th className="stick">Alternativa</th><th className="r">Costo estimado</th>
              <th className="r"><span className="inline-flex items-center">5% peor<Info about="el 5% peor">CVaR 95%: resultado medio en el 5% peor de las trayectorias, ya con el costo.</Info></span></th>
              <th className="r">Si termina en {rate(result.scenarios[worst])}</th><th>Requisitos</th><th>Proveedor y cotización</th><th><span className="sr-only">Acción</span></th>
            </tr></thead>
            <tbody>
              {result.alternatives.map((a) => (
                <tr key={a.id} style={a.id === best.id ? { background: "var(--sunken)" } : undefined}>
                  <th scope="row" className="stick max-w-[17rem]" style={a.id === best.id ? { background: "var(--sunken)" } : undefined}>{INFO[a.id].name}<span className="block text-sm font-normal" style={{ color: "var(--mut)" }}>{INFO[a.id].what}</span>{a.excluded && <span className="tag mt-1.5 font-normal" data-tone="warn" style={{ whiteSpace: "normal" }}>{a.excluded}</span>}</th>
                  {a.numbers ? <><td className="r num">{mxn(a.numbers.cost)}</td><td className="r"><Net v={a.numbers.cvar95} /></td><td className="r"><Net v={a.numbers.scenarios[worst]} /></td></> : <td className="r" colSpan={3} style={{ color: "var(--mut)" }}>Sin estimación</td>}
                  <td className="text-sm">{INFO[a.id].needs}</td>
                  <td className="text-sm" style={{ color: "var(--mut)" }}>{a.id === "nada" ? "No aplica" : a.numbers ? "Estimación del modelo. Sin proveedor." : "Requiere cotización. Sin proveedor."}</td>
                  <td><button type="button" className="btn btn-2 whitespace-nowrap" aria-pressed={choice === a.id} disabled={!a.numbers && a.id !== "swap"} onClick={() => onChoice(a.id)}>Elegir<span className="sr-only"> {INFO[a.id].name}</span></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 max-w-[84ch] text-sm" style={{ color: "var(--mut)" }}>Resultado frente a tu referencia de {rate(input.ref)}: <span style={{ color: "var(--bad-ink)" }}>−</span> pierdes, <span style={{ color: "var(--good)" }}>+</span> ganas. Las posiciones cortas, los ETF inversos y el apalancamiento no aparecen: no sustituyen una cobertura y pueden perder más de lo esperado.</p>
      </div>

      <GamePanel game={result.game} />
    </div>
  );
}
