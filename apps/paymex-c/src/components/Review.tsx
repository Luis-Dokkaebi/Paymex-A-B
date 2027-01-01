"use client";

import { useState } from "react";
import type { Coverage, Review as Data } from "@/lib/review";
import { append, type AuditEntry } from "@/shared/security/audit";
import { fmt } from "@/shared/quant/format";
import { Segmented } from "@/shared/ui/Controls";
import { Origin } from "./Source";

const line = (c: Coverage) => <><span className="num">{c.exceptions}</span> días rebasaron el VaR; se esperaban <span className="num">{fmt(c.expected)}</span> de <span className="num">{c.n}</span></>;

/** Una vuelta real del ciclo de gobierno: el servidor prueba, una persona decide, la bitácora lo registra. */
export function Review() {
  const [shock, setShock] = useState(true);
  const [data, setData] = useState<Data | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  const [log, setLog] = useState<AuditEntry[]>([]);
  const [decided, setDecided] = useState(false);
  const version = 1 + log.filter((e) => e.action === "Aprobada").length / 10;
  const run = async () => {
    setState("busy");
    try {
      const r = await fetch("/api/revision", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ shock }) });
      if (!r.ok) throw new Error();
      setData((await r.json()) as Data);
      setDecided(false);
      setState("idle");
    } catch {
      setState("error");
    }
  };
  const decide = async (ok: boolean) => {
    setLog(await append(log, { actor: "Persona", action: ok ? "Aprobada" : "Rechazada", detail: `Propuesta ${data!.proposal!.fingerprint.slice(0, 12)}` }));
    setDecided(true);
  };
  const p = data?.proposal;
  const pass = p?.invariants.every((i) => i.ok);
  return (
    <div className="src mt-8 p-5 sm:p-8" data-kind="simulado">
      <div className="flex flex-wrap items-center justify-between gap-3"><Origin kind="simulado" /><span className="tag" style={{ background: "#fff" }}>Versión {fmt(version, 1)} en esta demostración</span></div>
      <div className="panel mt-5 flex flex-wrap items-end gap-5 p-5">
        <div className="w-full sm:w-80"><Segmented label="Mercado de prueba" value={shock ? 1 : 0} onChange={(v) => { setShock(v === 1); setData(null); }} options={[{ value: 1, label: "Con choque" }, { value: 0, label: "En calma" }]} /></div>
        <button type="button" className="btn" disabled={state === "busy"} onClick={() => void run()}>{state === "busy" ? "Revisando…" : "Revisar el modelo"}</button>
        {state === "error" && <p role="alert" className="field-error">No se pudo revisar. Intenta otra vez.</p>}
      </div>
      {data && (
        <ol className="panel mt-4 p-5 sm:p-6" aria-live="polite">
          <Step n={1} title={data.detected ? "Se detectó una desviación" : "No hay desviación"}>Periodo reciente: {line(data.recent)}.{!data.detected && " No se propone ningún cambio."}</Step>
          {p && <>
            <Step n={2} title="Propuesta">{p.change}.</Step>
            <Step n={3} title="Prueba en días que la propuesta no vio">
              <table className="mt-2 w-full max-w-xl"><thead><tr className="text-sm" style={{ color: "var(--mut)" }}><th /><th className="text-right font-normal">Hoy</th><th className="text-right font-normal">Propuesta</th></tr></thead><tbody>
                <tr><th scope="row" className="py-1 text-left font-normal">Error de pronóstico</th><td className="num text-right">{fmt(p.before.error, 3)}</td><td className="num text-right">{fmt(p.after.error, 3)}</td></tr>
                <tr><th scope="row" className="py-1 text-left font-normal">Días sobre el VaR (esperados {fmt(p.after.expected)})</th><td className="num text-right">{p.before.exceptions}</td><td className="num text-right">{p.after.exceptions}</td></tr>
              </tbody></table>
              {Math.abs(p.after.exceptions - p.after.expected) > Math.abs(p.before.exceptions - p.before.expected) && <p className="mt-2"><b className="font-semibold">Tiene un costo:</b> baja el error, pero los días sobre el VaR se alejan más de lo esperado. Por eso decide una persona.</p>}
            </Step>
            <Step n={4} title="Reglas que no se pueden romper"><ul className="mt-1 grid gap-1.5">{p.invariants.map((i) => <li key={i.name}><span className="tag mr-2" data-tone={i.ok ? "good" : "bad"}>{i.ok ? "Cumple" : "Falla"}</span>{i.name}</li>)}</ul></Step>
            <Step n={5} title="Decide una persona">
              {decided ? <>Quedó registrada como <b className="font-semibold">{log[log.length - 1].action.toLowerCase()}</b>.</> : <span className="mt-2 flex flex-wrap gap-2"><button type="button" className="btn" disabled={!pass} onClick={() => void decide(true)}>Aprobar</button><button type="button" className="btn btn-2" onClick={() => void decide(false)}>Rechazar</button></span>}
            </Step>
          </>}
          {log.length > 0 && <Step n={6} title="Bitácora">{log.map((e) => <span key={e.hash} className="block text-sm"><span className="num">{e.hash.slice(0, 12)}…</span> {e.detail}: {e.action.toLowerCase()}</span>)}</Step>}
        </ol>
      )}
      <p className="mt-4 max-w-[80ch] text-sm" style={{ color: "var(--mut)" }}>El servidor corre la prueba completa cada vez. Aprobar aquí solo cambia el número de versión de esta demostración: no modifica el motor ni ninguna política real.</p>
    </div>
  );
}

const Step = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => (
  <li className="grid grid-cols-[1.8rem_minmax(0,1fr)] border-t py-4 first:border-t-0 first:pt-0" style={{ borderColor: "var(--line)" }}><span className="num" style={{ color: "var(--mut)" }}>{n}</span><div><b className="font-semibold">{title}</b><div>{children}</div></div></li>
);
