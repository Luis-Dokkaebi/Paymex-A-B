"use client";

import { useEffect, useState } from "react";
import { addDays, isoDay, summary, type ExposureRecord } from "@/lib/exposures";
import type { InstrumentId, ShieldInput } from "@/lib/shield";
import { useAnalysis, useExposures } from "@/lib/use-shield";
import { fmt, mxn } from "@/shared/quant/format";
import { Info } from "../Source";
import { StepCompare } from "./StepCompare";
import { StepExposure, type Draft } from "./StepExposure";
import { StepMonitor } from "./StepMonitor";
import { StepRequest } from "./StepRequest";
import { StepRisk } from "./StepRisk";

const STEPS = [["registrar", "Registrar"], ["medir", "Medir"], ["comparar", "Comparar"], ["solicitar", "Solicitar"], ["monitorear", "Monitorear"]] as const;

export function Flow() {
  const [today] = useState(() => isoDay(new Date()));
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>({ name: "", side: "exportador", currency: "USD", amount: 1_000_000, ref: 19, margin: 0.15, due: addDays(today, 60), docs: [], confirmed: false });
  const [terms, setTerms] = useState({ coverage: 1, budget: 0.03, upside: false, collateral: true });
  const [choice, setChoice] = useState<InstrumentId | null>(null);
  const store = useExposures();
  const days = Math.round((Date.parse(draft.due) - Date.parse(today)) / 86_400_000);
  const input: ShieldInput | null = draft.confirmed
    ? { side: draft.side, currency: draft.currency, amount: draft.amount, ref: draft.ref, days, margin: draft.margin, deductible: 0, ...terms }
    : null;
  const analysis = useAnalysis(input);
  const ready = input && analysis.result ? { input, result: analysis.result } : null;

  useEffect(() => {
    const sync = () => {
      const i = STEPS.findIndex(([id]) => "#" + id === location.hash);
      if (i >= 0) setStep(i);
    };
    sync();
    addEventListener("hashchange", sync);
    return () => removeEventListener("hashchange", sync);
  }, []);
  const go = (i: number) => {
    setStep(i);
    history.replaceState(null, "", "#" + STEPS[i][0]);
    document.getElementById("flujo")?.scrollIntoView();
  };

  const s = summary(store.records, today);
  const strip: [string, string, string][] = [
    ["Exposición total", mxn(s.total), "Suma del valor de referencia de tus exposiciones vigentes guardadas."],
    ["Plazo promedio", s.days === null ? "Sin datos" : `${fmt(s.days)} días`, "Días al vencimiento, ponderados por valor."],
    ["Pérdida si se mueve 10%", mxn(s.loss), "Escenario ilustrativo: 10% en contra de cada exposición."],
    ["Cobertura solicitada", mxn(s.requested), "Parte que marcaste para proteger. Preparar una solicitud no es estar cubierto."],
    ["Cobertura confirmada", mxn(s.confirmed), "Solo un proveedor conectado puede confirmarla. Hoy no hay ninguno."],
    ["Riesgo residual", mxn(s.total - s.confirmed), "Exposición total menos cobertura confirmada."],
  ];

  return (
    <>
      {s.count > 0 && (
        <dl className="wrap mt-10 grid grid-cols-2 gap-x-6 gap-y-5 border-y py-5 md:grid-cols-3 xl:grid-cols-6" style={{ borderColor: "var(--line)" }} aria-label="Resumen de exposiciones">
          {strip.map(([a, b, f]) => <div key={a}><dt className="flex items-center text-sm" style={{ color: "var(--mut)" }}>{a}<Info about={a.toLowerCase()}>{f}</Info></dt><dd className="num text-lg">{b}</dd></div>)}
        </dl>
      )}
      <section id="flujo" className="wrap mt-10 mb-28" aria-label="Flujo de la operación">
        <ol className="grid grid-cols-5 border-b" style={{ borderColor: "var(--strong)" }}>
          {STEPS.map(([id, label], i) => (
            <li key={id}>
              <button type="button" aria-current={i === step ? "step" : undefined} disabled={(i === 1 || i === 2) && !ready} onClick={() => go(i)}
                className="flex min-h-[52px] w-full flex-col items-start justify-center gap-x-2 border-b-[3px] px-0.5 text-left text-[0.75rem] font-medium disabled:opacity-45 sm:flex-row sm:items-center sm:justify-start sm:px-3 sm:text-base"
                style={{ borderColor: i === step ? "var(--ink)" : "transparent", color: i === step ? "var(--ink)" : "var(--mut)" }}>
                <span className="num">{i + 1}</span><span className="max-w-full truncate">{label}</span>
              </button>
            </li>
          ))}
        </ol>
        {analysis.failed && (
          <p role="alert" className="mt-6 flex flex-wrap items-center gap-4"><span>No se pudo calcular. Tus datos siguen aquí.</span><button type="button" className="btn btn-2" onClick={analysis.retry}>Reintentar</button></p>
        )}
        <div className="mt-8" aria-busy={analysis.busy}>
          {step === 0 && <StepExposure today={today} draft={draft} onChange={setDraft} busy={analysis.busy} ready={Boolean(ready)} onNext={() => go(1)} />}
          {step === 1 && ready && <StepRisk {...ready} onNext={() => go(2)} />}
          {step === 2 && ready && <StepCompare {...ready} terms={terms} onTerms={setTerms} choice={choice} onChoice={(c) => { setChoice(c); go(3); }} />}
          {(step === 1 || step === 2) && !ready && <Empty onClick={() => go(0)} />}
          {step === 3 && <StepRequest ready={ready} draft={draft} choice={choice ?? ready?.result.suggested ?? null} onStart={() => go(0)} onSave={async (r: ExposureRecord) => {
            await store.commit("Solicitud preparada", `${r.name} · ${r.id}`, (rs) => [r, ...rs]);
            setDraft((d) => ({ ...d, name: "", docs: [], confirmed: false }));
            setChoice(null);
            go(4);
          }} />}
          {step === 4 && <StepMonitor today={today} records={store.records} log={store.log} commit={store.commit} persisted={store.persisted} onStart={() => go(0)} />}
        </div>
      </section>
    </>
  );
}

const Empty = ({ onClick }: { onClick: () => void }) => (
  <div className="src p-8" data-kind="medir"><p className="text-lg">Primero registra y confirma una exposición.</p><button type="button" className="btn mt-4" onClick={onClick}>Registrar exposición</button></div>
);
