"use client";

import { useEffect, useId, useState } from "react";
import { alerts, daysBetween, statusOf, type ExposureRecord } from "@/lib/exposures";
import { INFO } from "@/lib/instruments";
import type { Maybe } from "@/lib/unit";
import { analyzeRemote } from "@/lib/use-shield";
import { money, mxn, pct, rate } from "@/shared/quant/format";
import { firstBroken, type AuditEntry } from "@/shared/security/audit";
import { MaybeField } from "../MaybeField";
import { Origin } from "../Source";

type Commit = (action: string, detail: string, change?: (r: ExposureRecord[]) => ExposureRecord[]) => Promise<void>;
interface Props { today: string; records: ExposureRecord[]; log: AuditEntry[]; commit: Commit; persisted: boolean; onStart: () => void }

const stamp = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short" });

export function StepMonitor({ today, records, log, commit, persisted, onStart }: Props) {
  const [broken, setBroken] = useState<number | null>(null);
  useEffect(() => { void firstBroken(log).then(setBroken); }, [log]);
  const list = alerts(records, today);
  if (!records.length)
    return <div className="src p-8" data-kind="medir"><h2 className="text-2xl font-semibold">Aún no hay exposiciones guardadas</h2><p className="mt-2 text-lg" style={{ color: "var(--mut)" }}>Cuando prepares una solicitud, aquí verás vencimientos, alertas y resultado.</p><button type="button" className="btn mt-5" onClick={onStart}>Registrar exposición</button></div>;
  return (
    <div>
      <h2 className="h2">{list.length ? `${list.length} ${list.length === 1 ? "pendiente" : "pendientes"} por atender` : "Todo al día"}</h2>
      {!persisted && <p className="field-error mt-3 text-base">Tu navegador no permite guardar. Al recargar se pierde todo.</p>}
      {list.length > 0 && <ul className="mt-5 border-t" style={{ borderColor: "var(--strong)" }}>{list.map((a) => <li key={a.id} className="grid gap-x-6 gap-y-1 border-b py-3.5 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" style={{ borderColor: "var(--line)" }}><span className="flex items-baseline gap-3"><span className="tag" data-tone={a.tone}>{a.tone === "bad" ? "Urgente" : "Revisar"}</span>{a.text}</span><span style={{ color: "var(--mut)" }}>{a.action}</span></li>)}</ul>}
      <div className="mt-10 grid gap-5">{records.map((r) => <Card key={r.id} r={r} today={today} commit={commit} />)}</div>
      <section className="mt-14" aria-labelledby="bitacora">
        <div className="flex flex-wrap items-center justify-between gap-3"><h3 id="bitacora" className="text-xl font-semibold">Bitácora</h3><span className="tag" data-tone={broken === null ? "good" : "bad"}>{broken === null ? "Cadena íntegra" : `Registro ${broken} alterado`}</span></div>
        <ol className="mt-3 border-t" style={{ borderColor: "var(--strong)" }}>{[...log].reverse().slice(0, 12).map((e) => <li key={e.hash} className="grid gap-x-6 border-b py-2.5 md:grid-cols-[11rem_minmax(0,1fr)_10rem]" style={{ borderColor: "var(--line)" }}><span className="text-sm" style={{ color: "var(--mut)" }}>{stamp.format(new Date(e.at))}</span><span><b className="font-semibold">{e.action}.</b> {e.detail}</span><span className="num text-sm" style={{ color: "var(--mut)" }}>{e.hash.slice(0, 12)}…</span></li>)}</ol>
        <p className="mt-3 max-w-[76ch] text-sm" style={{ color: "var(--mut)" }}>Cada registro incluye la huella SHA-256 del anterior: cambiar uno rompe la cadena. Vive en este navegador, así que detecta alteraciones, pero no reemplaza un registro en servidor ni los controles de acceso.</p>
      </section>
    </div>
  );
}

function Card({ r, today, commit }: { r: ExposureRecord; today: string; commit: Commit }) {
  const st = statusOf(r, today);
  const left = daysBetween(today, r.due);
  const [panel, setPanel] = useState<"cotizar" | "conciliar" | null>(null);
  const update = (action: string, detail: string, patch: Partial<ExposureRecord>) => commit(action, `${r.name} · ${detail}`, (rs) => rs.map((x) => (x.id === r.id ? { ...x, ...patch } : x)));
  const off = st === "Cancelada";
  return (
    <article className="panel p-5 sm:p-6" aria-label={r.name}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div><h3 className="text-xl font-semibold">{r.name}</h3><p style={{ color: "var(--mut)" }}>{r.input.side === "exportador" ? "Cobras" : "Pagas"} {money(r.input.amount, r.input.currency)} el {r.due}</p></div>
        <span className="tag" data-tone={st === "Vencida" ? "bad" : st === "Borrador" ? "warn" : undefined}>{st}</span>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-4">
        {([
          ["Vencimiento", left >= 0 ? `${left} ${left === 1 ? "día" : "días"}` : `Hace ${-left} ${left === -1 ? "día" : "días"}`],
          ["Alternativa elegida", INFO[r.instrument].name],
          ["Costo del modelo", r.estimate === null ? "Sin estimación" : mxn(r.estimate)],
          ["Exposición sin cubrir", `${mxn(r.input.amount * r.input.ref)}, ${pct(1)}`],
        ] as const).map(([a, b]) => <div key={a}><dt className="text-sm" style={{ color: "var(--mut)" }}>{a}</dt><dd className="font-medium">{b}</dd></div>)}
      </dl>
      {r.quotes.length > 0 && (
        <div className="scroll-x mt-5" tabIndex={0} role="region" aria-label={`Cotizaciones de ${r.name}`}>
          <table className="tbl min-w-[36rem]"><thead><tr><th>Cotización que capturaste</th><th className="r">Costo</th><th className="r">Frente al modelo</th><th>Vence</th></tr></thead>
            <tbody>{[...r.quotes].sort((a, b) => a.cost - b.cost).map((q, i) => <tr key={i}><th scope="row">{q.provider}<span className="block text-sm font-normal" style={{ color: "var(--mut)" }}>{q.firm ? "Firme" : "Indicativa"}, sin verificar</span></th><td className="r num">{mxn(q.cost)}</td><td className="r num">{r.estimate ? `${q.cost >= r.estimate ? "+" : "−"}${pct(Math.abs(q.cost / r.estimate - 1))}` : "—"}</td><td>{q.expires}{q.expires < today && <span className="tag ml-2" data-tone="warn">Vencida</span>}</td></tr>)}</tbody></table>
        </div>
      )}
      {r.settled && (
        <div className="src mt-5 p-5" data-kind="calculo">
          <Origin kind="calculo" />
          <p className="mt-2 text-lg">Terminó en <span className="num">{rate(r.settled.rate)}</span>. Sin cobertura, el resultado fue <Result v={r.settled.open} />{r.settled.covered !== null && r.instrument !== "nada" && <>; con {INFO[r.instrument].name.toLowerCase()} según el modelo habría sido <Result v={r.settled.covered} /></>}.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--mut)" }}>Compara contra la confirmación y el comprobante de tu proveedor. Este cálculo no los sustituye.</p>
        </div>
      )}
      {!off && !r.settled && (
        <div className="mt-5 flex flex-wrap gap-2">
          {r.instrument !== "nada" && st !== "Vencida" && <button type="button" className="btn btn-2" aria-expanded={panel === "cotizar"} onClick={() => setPanel(panel === "cotizar" ? null : "cotizar")}>Capturar cotización</button>}
          <button type="button" className="btn btn-2" aria-expanded={panel === "conciliar"} onClick={() => setPanel(panel === "conciliar" ? null : "conciliar")}>Conciliar resultado</button>
          {st !== "Vencida" && <button type="button" className="btn btn-2" onClick={() => void update("Solicitud cancelada", r.id, { status: "Cancelada" })}>Cancelar solicitud</button>}
        </div>
      )}
      {panel === "cotizar" && <QuoteForm today={today} onSave={(q) => { setPanel(null); void update("Cotización capturada", `${q.provider}, ${mxn(q.cost)}`, { quotes: [...r.quotes, q], status: "Cotización recibida" }); }} />}
      {panel === "conciliar" && <SettleForm r={r} onSave={(s) => { setPanel(null); void update("Resultado conciliado", `tipo de cambio final ${rate(s.rate)}`, { settled: s }); }} />}
    </article>
  );
}

const Result = ({ v }: { v: number }) => <b className="num font-medium whitespace-nowrap" style={{ color: v > 0.5 ? "var(--bad-ink)" : v < -0.5 ? "var(--good)" : undefined }}>{v > 0.5 ? `perder ${mxn(v)}` : v < -0.5 ? `ganar ${mxn(-v)}` : "sin cambio"}</b>;

function QuoteForm({ today, onSave }: { today: string; onSave: (q: ExposureRecord["quotes"][number]) => void }) {
  const id = useId();
  const [provider, setProvider] = useState("");
  const [cost, setCost] = useState<Maybe>(null);
  const [expires, setExpires] = useState(today);
  const [firm, setFirm] = useState(false);
  const [err, setErr] = useState("");
  return (
    <form className="mt-5 grid gap-5 rounded-lg p-5 sm:grid-cols-2 lg:grid-cols-4" style={{ background: "var(--sunken)" }} noValidate onSubmit={(e) => {
      e.preventDefault();
      if (!provider.trim()) return setErr("Escribe quién cotizó.");
      if (cost === null || cost <= 0) return setErr("Escribe el costo total.");
      if (!expires || expires < today) return setErr("La vigencia debe ser de hoy en adelante.");
      onSave({ provider: provider.trim().slice(0, 80), cost, expires, firm });
    }}>
      <div><label className="field-label" htmlFor={id + "p"}>Quién cotizó</label><div className="field"><input id={id + "p"} className="text" value={provider} onChange={(e) => setProvider(e.target.value)} /></div></div>
      <MaybeField label="Costo total" prefix="MXN" placeholder="0" value={cost} onChange={setCost} />
      <div><label className="field-label" htmlFor={id + "v"}>Vigente hasta</label><div className="field"><input id={id + "v"} type="date" min={today} value={expires} onChange={(e) => setExpires(e.target.value)} /></div></div>
      <label className="flex min-h-[44px] items-center gap-3 self-end"><input type="checkbox" className="size-5 accent-[#0c1512]" checked={firm} onChange={(e) => setFirm(e.target.checked)} />Es una cotización firme</label>
      <div className="sm:col-span-2 lg:col-span-4"><button type="submit" className="btn">Guardar cotización</button>{err && <p role="alert" className="field-error">{err}</p>}</div>
    </form>
  );
}

function SettleForm({ r, onSave }: { r: ExposureRecord; onSave: (s: NonNullable<ExposureRecord["settled"]>) => void }) {
  const [final, setFinal] = useState<Maybe>(null);
  const [state, setState] = useState<"" | "busy" | string>("");
  return (
    <form className="mt-5 flex flex-wrap items-end gap-4 rounded-lg p-5" style={{ background: "var(--sunken)" }} noValidate onSubmit={async (e) => {
      e.preventDefault();
      if (!final || final < 0.01) return setState("Escribe el tipo de cambio en que liquidaste.");
      setState("busy");
      try {
        const res = await analyzeRemote({ ...r.input, final });
        const at = (id: string) => res.alternatives.find((a) => a.id === id)?.numbers?.atFinal ?? null;
        onSave({ rate: final, open: at("nada") ?? 0, covered: at(r.instrument) });
      } catch {
        setState("No se pudo calcular. Intenta otra vez.");
      }
    }}>
      <div className="w-full sm:w-64"><MaybeField label="Tipo de cambio al liquidar" suffix={`MXN/${r.input.currency}`} max={1000} placeholder="0.00" value={final} onChange={setFinal} /></div>
      <button type="submit" className="btn" disabled={state === "busy"}>{state === "busy" ? "Calculando…" : "Comparar resultado"}</button>
      {state && state !== "busy" && <p role="alert" className="field-error w-full">{state}</p>}
    </form>
  );
}
