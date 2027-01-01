"use client";

import { useMemo, useState } from "react";
import { AGENTS, ATTACKS, runPipeline, type AgentId, type AttackId, type PipelineResult, type Status } from "@/lib/agents";
import { DEMO_COSTS } from "@/shared/quant/hedge";
import { returnsOf, syntheticSeries } from "@/shared/quant/volatility";
import { firstBroken, type AuditEntry } from "@/shared/security/audit";
import { useDesk } from "./Desk";

const POS: Record<AgentId, [number, number]> = { A1: [90, 190], A2: [250, 80], A3: [250, 300], A4: [430, 190], A5: [590, 80], A6: [690, 250] };
const TONE: Record<Status, string> = { ok: "var(--good)", alerta: "var(--warn)", bloqueo: "var(--bad)" };
const LABEL: Record<Status, string> = { ok: "Listo", alerta: "Alerta", bloqueo: "Bloqueado" };
const EXAMPLES = ["Nuevo arancel a manufacturas mexicanas", "Huelga en el puerto de Manzanillo", "Banxico cambia la tasa de interés"];

export function Agents() {
  const { op, market, policy } = useDesk();
  const [event, setEvent] = useState("");
  const [attack, setAttack] = useState<AttackId | null>(null);
  const [evidence, setEvidence] = useState(true);
  const [run, setRun] = useState<PipelineResult | null>(null);
  const [shown, setShown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [human, setHuman] = useState<null | "aprobada" | "devuelta">(null);
  const [tampered, setTampered] = useState<number | null>(null);
  const returns = useMemo(() => returnsOf(syntheticSeries(400, op.ref, market.vol, 11).prices), [op.ref, market.vol]);

  async function start() {
    setBusy(true);
    setHuman(null);
    setTampered(null);
    setShown(0);
    const r = await runPipeline({ op, evidence, event, attack, returns, market, costs: DEMO_COSTS, policy });
    setRun(r);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (let i = 1; i <= r.steps.length; i++) {
      if (!still) await new Promise((ok) => setTimeout(ok, 420));
      setShown(i);
    }
    setBusy(false);
  }
  async function tamper() {
    if (!run) return;
    const fake: AuditEntry[] = run.log.map((e, i) => (i === 1 ? { ...e, detail: e.detail + " (editado)" } : e));
    setTampered(await firstBroken(fake));
  }

  const steps = run?.steps.slice(0, shown) ?? [];
  const state = (id: AgentId) => steps.find((s) => s.agent === id)?.status;
  const edges = run?.edges.filter((e) => state(e.from)) ?? [];
  const finished = run && shown === run.steps.length;

  return (
    <>
      <section className="wrap pt-10 lg:pt-14">
        <h1 className="wide max-w-[26ch] text-[clamp(1.8rem,3.8vw,2.8rem)] font-semibold leading-[1.1]">Seis agentes revisan. Una persona decide.</h1>
        <p className="mt-4 max-w-[66ch] text-lg leading-relaxed" style={{ color: "var(--mut)" }}>
          Escribe un evento o lanza un ataque y mira qué conexiones se encienden. Cada agente aplica reglas fijas y verificables: no hay un modelo de lenguaje detrás de esta demo.
        </p>
      </section>

      <section className="wrap mt-10 grid items-start gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <form className="panel grid gap-5 p-5" onSubmit={(e) => { e.preventDefault(); void start(); }}>
          <div>
            <label htmlFor="evento" className="field-label">Evento geopolítico (opcional)</label>
            <div className="field"><textarea id="evento" className="text" rows={2} maxLength={200} value={event} onChange={(e) => setEvent(e.target.value)} placeholder="Ejemplo: nuevo arancel" /></div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {EXAMPLES.map((t) => (
                <button key={t} type="button" className="rounded-md border px-2 py-1.5 text-left text-sm hover:bg-[var(--sunken)]" style={{ borderColor: "var(--line)", color: "var(--mut)" }} onClick={() => setEvent(t)}>{t}</button>
              ))}
            </div>
          </div>
          <fieldset>
            <legend className="field-label">Ataque simulado</legend>
            <div className="mt-2 grid gap-1">
              {[{ id: null, label: "Ninguno", detail: "" }, ...ATTACKS].map((a) => (
                <label key={a.id ?? "no"} className="flex gap-3 rounded-md p-2 hover:bg-[var(--sunken)]">
                  <input type="radio" name="ataque" className="mt-1 size-4 flex-none accent-[var(--act)]" checked={attack === a.id} onChange={() => setAttack(a.id)} />
                  <span className="text-[0.9375rem]">{a.label}{a.detail && <span className="block text-sm" style={{ color: "var(--mut)" }}>{a.detail}</span>}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center gap-3">
            <input type="checkbox" className="size-4 accent-[var(--act)]" checked={evidence} onChange={(e) => setEvidence(e.target.checked)} />
            La operación trae factura
          </label>
          <button className="btn w-full" disabled={busy}>{busy ? "Revisando…" : "Revisar operación"}</button>
        </form>

        <div className="grid min-w-0 gap-6">
          <div className="panel p-3 sm:p-5">
            <svg viewBox="0 0 780 360" className="hidden h-auto w-full sm:block" role="img" aria-label="Grafo de agentes. Las conexiones activas se listan debajo.">
              {edges.map((e, i) => {
                const [x1, y1] = POS[e.from];
                const [x2, y2] = POS[e.to];
                const a = Math.atan2(y2 - y1, x2 - x1);
                const [sx, sy, tx, ty] = [x1 + 38 * Math.cos(a), y1 + 38 * Math.sin(a), x2 - 42 * Math.cos(a), y2 - 42 * Math.sin(a)];
                return (
                  <g key={i} stroke="var(--act)" fill="none" strokeWidth="2" strokeLinecap="round">
                    <line x1={sx} y1={sy} x2={tx} y2={ty} />
                    <path d={`M${tx - 9 * Math.cos(a - 0.45)} ${ty - 9 * Math.sin(a - 0.45)}L${tx} ${ty}L${tx - 9 * Math.cos(a + 0.45)} ${ty - 9 * Math.sin(a + 0.45)}`} />
                  </g>
                );
              })}
              {AGENTS.map((a) => {
                const [cx, cy] = POS[a.id];
                const s = state(a.id);
                return (
                  <g key={a.id}>
                    <circle cx={cx} cy={cy} r="34" fill="var(--sunken)" stroke={s ? TONE[s] : "var(--strong)"} strokeWidth={s ? 3 : 1.5} />
                    <text x={cx} y={cy + 6} textAnchor="middle" fontSize="17" className="num" fill={s ? "var(--ink)" : "var(--mut)"}>{a.id}</text>
                    <text x={cx} y={cy + 55} textAnchor="middle" fontSize="14" fill="var(--ink)">{a.name}</text>
                    {s && <text x={cx} y={cy + 73} textAnchor="middle" fontSize="13" fill="var(--mut)">{LABEL[s]}</text>}
                  </g>
                );
              })}
            </svg>
            <ol className="grid gap-0 sm:mt-2 sm:border-t" style={{ borderColor: "var(--line)" }} aria-live="polite">
              {AGENTS.map((a) => {
                const s = steps.find((q) => q.agent === a.id);
                const skipped = finished && !s;
                return (
                  <li key={a.id} className="grid gap-x-4 gap-y-1 border-b px-2 py-3 last:border-0 sm:grid-cols-[2.2rem_11rem_minmax(0,1fr)_auto]" style={{ borderColor: "var(--line)" }}>
                    <span className="num" style={{ color: "var(--mut)" }}>{a.id}</span>
                    <b className="font-semibold">{a.name}</b>
                    <span style={{ color: s ? "var(--ink)" : "var(--mut)" }}>{s ? s.out : skipped ? "No participó: nada lo activó" : a.job}</span>
                    {s && <span className="tag w-fit self-start" data-tone={s.status === "ok" ? "good" : s.status === "alerta" ? "warn" : "bad"}>{LABEL[s.status]}</span>}
                  </li>
                );
              })}
            </ol>
          </div>

          {finished && run && (
            <div className="panel p-5 sm:p-7">
              <h2 className="text-xl font-semibold">
                {run.decision === "rechazada" ? "Rechazada. Nada se ejecuta." : human === "aprobada" ? "Aprobada en la demo. No se envió ninguna orden." : human === "devuelta" ? "Devuelta al estructurador." : "Lista para que una persona decida"}
              </h2>
              {run.reasons.length > 0 && <ul className="mt-3 list-disc pl-5" style={{ color: "var(--mut)" }}>{run.reasons.map((t) => <li key={t}>{t}</li>)}</ul>}
              {run.decision !== "rechazada" && !human && (
                <div className="mt-4 flex flex-wrap gap-3">
                  <button className="btn" onClick={() => setHuman("aprobada")}>Aprobar en la demo</button>
                  <button className="btn btn-2" onClick={() => setHuman("devuelta")}>Devolver</button>
                </div>
              )}
              <h3 className="mt-7 font-semibold">Por qué se encendió cada conexión</h3>
              <ul className="mt-2 grid gap-1.5 text-[0.9375rem]">
                {run.edges.map((e, i) => <li key={i} className="flex gap-3"><span className="num w-[5.5rem] flex-none" style={{ color: "var(--mut)" }}>{e.from} a {e.to}</span>{e.why}</li>)}
              </ul>
            </div>
          )}

          {finished && run && (
            <div className="panel">
              <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:px-7">
                <div>
                  <h2 className="text-lg font-semibold">Bitácora encadenada</h2>
                  <p className="text-sm" style={{ color: "var(--mut)" }}>Cada registro lleva el SHA-256 del anterior.</p>
                </div>
                <button className="btn btn-2" onClick={() => void tamper()}>Alterar el registro 2</button>
              </div>
              {tampered !== null && <p role="status" className="px-5 pb-4 sm:px-7"><span className="tag" data-tone="bad">Alteración detectada en el registro {tampered}</span></p>}
              <div className="scroll-x px-1 pb-2 sm:px-3">
                <table className="tbl min-w-[40rem]">
                  <thead><tr><th>N.º</th><th>Hora (UTC)</th><th>Agente</th><th>Detalle</th><th>Huella</th></tr></thead>
                  <tbody>
                    {run.log.map((e) => (
                      <tr key={e.n}><td className="num">{e.n}</td><td className="num">{e.at.slice(11, 19)}</td><td className="num">{e.actor}</td><td>{e.detail}</td><td className="num" style={{ color: "var(--mut)" }}>{e.hash.slice(0, 12)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="panel p-5 sm:p-7">
            <h2 className="text-lg font-semibold">Controles de ciberdefensa</h2>
            <p className="mt-1 text-sm" style={{ color: "var(--mut)" }}>Qué existe hoy en este sitio y qué se necesita antes de mover dinero. Auditar seguido no hace imposible un robo.</p>
            <div className="mt-4 grid gap-x-10 gap-y-6 md:grid-cols-2">
              <div>
                <h3 className="font-semibold">Funciona en esta demo</h3>
                <ul className="mt-2 grid gap-1.5 text-[0.9375rem]" style={{ color: "var(--mut)" }}>
                  <li>Huella de la orden aprobada</li><li>Lista de beneficiarios verificados</li><li>Detección de duplicados</li><li>Bitácora que delata cambios</li><li>API con llave comparada en tiempo constante</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold">Pendiente antes de operar</h3>
                <ul className="mt-2 grid gap-1.5 text-[0.9375rem]" style={{ color: "var(--mut)" }}>
                  <li>MFA real y gestión de identidades</li><li>Aprobación multifirma</li><li>Respaldos inmutables con prueba de restauración</li><li>Custodia y rotación de llaves</li><li>Prueba de penetración autorizada</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
      <div className="h-20" />
    </>
  );
}
