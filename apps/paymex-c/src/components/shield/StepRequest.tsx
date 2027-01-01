"use client";

import { INFO } from "@/lib/instruments";
import { NEEDS_PROVIDER, STATUSES, type ExposureRecord } from "@/lib/exposures";
import type { InstrumentId, ShieldInput, ShieldResult } from "@/lib/shield";
import { fmt, money, mxn, pct } from "@/shared/quant/format";
import { Origin } from "../Source";
import type { Draft } from "./StepExposure";

const ASK = [
  ["Costo total", "Prima o spread, comisiones y colateral, con moneda."],
  ["Cotización firme o indicativa", "Y hasta qué hora vale."],
  ["Monto protegido y no protegido", "Con nivel, deducible y límite."],
  ["Cuándo ganas y cuándo pierdes", "Escenarios donde conservas la ganancia o absorbes la pérdida."],
  ["Exclusiones y vencimiento", "Incluye cancelación y liquidación anticipada."],
  ["Quién es la contraparte", "Razón social, autorización, jurisdicción y custodio, si aplica."],
  ["Tarifa de Pay Mex", "Aparte y visible, cuando corresponda."],
];

export function requestText(r: ExposureRecord, result: ShieldResult | null): string {
  const i = r.input;
  const n = result?.alternatives.find((a) => a.id === r.instrument)?.numbers;
  return [
    "SOLICITUD DE COTIZACIÓN DE COBERTURA CAMBIARIA",
    "Borrador preparado con Pay Mex Safe. No es una orden ni una cobertura.", "",
    `Referencia: ${r.id}`, `Operación: ${r.name}`,
    `Exposición: ${i.side === "exportador" ? "por cobrar" : "por pagar"}, ${i.currency} ${fmt(i.amount, 2)}`,
    `Vencimiento: ${r.due} (${i.days} días)`, `Tipo de cambio de referencia: ${i.ref} MXN/${i.currency} (capturado por el cliente)`,
    `Instrumento de interés: ${INFO[r.instrument].name}`, `Parte a proteger: ${pct(i.coverage)}`, `Costo máximo: ${pct(i.budget, 1)} del valor protegido`,
    `Conservar ganancia favorable: ${i.upside ? "sí" : "no es requisito"}`, `Puede aportar garantía: ${i.collateral ? "sí" : "no"}`,
    n ? `Costo estimado por el modelo (simulación, no cotización): ${mxn(n.cost)}` : "Costo estimado por el modelo: sin estimación",
    "", "LA COTIZACIÓN DEBE INCLUIR", ...ASK.map(([a, b]) => `- ${a}: ${b}`),
    "", "EVIDENCIA", ...(r.docs.length ? r.docs.map((d) => `- ${d.name} · SHA-256 ${d.sha256}`) : ["- Sin documentos adjuntos"]),
  ].join("\n");
}

interface Props {
  ready: { input: ShieldInput; result: ShieldResult } | null;
  draft: Draft;
  choice: InstrumentId | null;
  onSave: (r: ExposureRecord) => Promise<void>;
  onStart: () => void;
}

export function StepRequest({ ready, draft, choice, onSave, onStart }: Props) {
  const id = choice ?? "nada";
  const numbers = ready?.result.alternatives.find((a) => a.id === id)?.numbers ?? null;
  const save = () => {
    if (!ready) return;
    const r: ExposureRecord = {
      id: "FX-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
      name: draft.name.trim() || `${draft.side === "exportador" ? "Cobro" : "Pago"} de ${money(draft.amount, draft.currency)}`,
      input: ready.input, due: draft.due, docs: draft.docs, instrument: id, estimate: numbers?.cost ?? null, status: "Borrador", quotes: [],
    };
    if (id !== "nada") {
      const url = URL.createObjectURL(new Blob([requestText(r, ready.result)], { type: "text/plain;charset=utf-8" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: `solicitud-${r.id}.txt` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    void onSave(r);
  };
  return (
    <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div>
        <h2 className="h2">{id === "nada" && ready ? "Decidiste conservar el riesgo" : "Pide una cotización de verdad"}</h2>
        <p className="mt-4 text-lg" style={{ color: "var(--mut)" }}>Todavía no hay un proveedor conectado, así que nada se envía. Preparamos la solicitud para que la lleves a tu banco o intermediario autorizado.</p>
        {ready ? (
          <div className="src mt-7 p-5 sm:p-6" data-kind="capturado" style={{ borderColor: "var(--ink)" }}>
            <dl>
              {([
                ["Exposición", `${draft.side === "exportador" ? "Cobras" : "Pagas"} ${money(draft.amount, draft.currency)}`],
                ["Vencimiento", `${draft.due}, en ${ready.input.days} días`],
                ["Alternativa", INFO[id].name],
                ...(id === "nada" ? [] : [["Parte a proteger", `${pct(ready.input.coverage)} = ${mxn(ready.result.notional * ready.input.coverage)}`], ["Sin proteger", mxn(ready.result.notional * (1 - ready.input.coverage))], ["Costo estimado", numbers ? `${mxn(numbers.cost)}, simulado` : "Sin estimación"]]),
              ] as [string, string][]).map(([a, b]) => <div key={a} className="flex justify-between gap-6 border-b py-2.5" style={{ borderColor: "var(--line)" }}><dt style={{ color: "var(--mut)" }}>{a}</dt><dd className="text-right font-medium">{b}</dd></div>)}
            </dl>
            <p className="mt-4 text-sm" style={{ color: "var(--mut)" }}>{INFO[id].risk}</p>
            <button type="button" className="btn mt-5 w-full sm:w-auto" onClick={save}>{id === "nada" ? "Guardar y monitorear" : "Preparar solicitud"}</button>
          </div>
        ) : <button type="button" className="btn mt-6" onClick={onStart}>Registrar exposición</button>}
      </div>
      <div>
        <h3 className="text-xl font-semibold">Antes de aceptar, exige esto</h3>
        <dl className="mt-3 border-t" style={{ borderColor: "var(--strong)" }}>{ASK.map(([a, b]) => <div key={a} className="grid gap-x-6 border-b py-3 sm:grid-cols-[13rem_minmax(0,1fr)]" style={{ borderColor: "var(--line)" }}><dt className="font-semibold">{a}</dt><dd style={{ color: "var(--mut)" }}>{b}</dd></div>)}</dl>
        <h3 className="mt-10 text-xl font-semibold">Estados de una solicitud</h3>
        <ul className="mt-3 grid gap-x-8 sm:grid-cols-2">{STATUSES.map((s) => <li key={s} className="flex items-baseline justify-between gap-4 border-b py-2.5" style={{ borderColor: "var(--line)", color: NEEDS_PROVIDER.includes(s) ? "var(--mut)" : undefined }}>{s}{NEEDS_PROVIDER.includes(s) && <span className="text-sm">Necesita proveedor</span>}</li>)}</ul>
        <p className="mt-5"><Origin kind="cotizacion" /><span className="ml-3 text-sm" style={{ color: "var(--mut)" }}>Esta etiqueta aparecerá cuando un proveedor conectado responda.</span></p>
      </div>
    </div>
  );
}
