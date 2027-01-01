"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Estimate } from "@/lib/engine";
import { parseContact } from "@/lib/contact";
import { addDays, daysLeft, isoDay, type Doc } from "@/lib/records";
import { useStore } from "@/lib/store";
import { analyze, COVER_LIMIT } from "@/shared/quant/analysis";
import { adverseMove } from "@/shared/quant/fx";
import { compact, fmt, money, mxn, pct, rate } from "@/shared/quant/format";
import { indemnity } from "@/shared/quant/pricing";
import { CURRENCIES, type OperationInput } from "@/shared/quant/validate";
import { LineChart } from "@/shared/ui/Chart";
import { NumberField, Segmented, Slider } from "@/shared/ui/Controls";

const STEPS = ["Operación", "Diagnóstico", "Estimación", "Solicitud", "Seguimiento"];
const TERMS = [30, 60, 90];

export function Wizard() {
  const [step, setStep] = useState(0);
  const [op, setOpRaw] = useState<OperationInput>({ side: "exportador", currency: "USD", amount: 1_000_000, days: 60, ref: 19.6, coverage: 0.8, deductible: 0 });
  const [name, setName] = useState("");
  const [today, setToday] = useState("");
  const [est, setEst] = useState<Estimate | null>(null);
  const [state, setState] = useState<"" | "cargando" | "error">("");
  const [savedName, setSavedName] = useState("");
  const head = useRef<HTMLHeadingElement>(null);
  const { commit, persisted } = useStore();
  const setOp = (p: Partial<OperationInput>) => {
    setOpRaw((o) => ({ ...o, ...p }));
    setEst(null);
  };

  useEffect(() => {
    setToday(isoDay(new Date()));
    const q = new URLSearchParams(location.search);
    const p: Partial<OperationInput> = {};
    const t = q.get("tipo");
    if (t === "exportador" || t === "importador") p.side = t;
    const m = Number(q.get("monto"));
    if (m >= 1_000 && m <= 1e9) p.amount = m;
    const c = Number(q.get("cobertura"));
    if (q.has("cobertura") && c >= 0 && c <= 100) p.coverage = c / 100;
    setOpRaw((o) => ({ ...o, ...p }));
  }, []);

  function go(n: number) {
    setStep(n);
    requestAnimationFrame(() => {
      head.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    });
  }

  async function diagnose() {
    setState("cargando");
    try {
      const r = await fetch("/api/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(op) });
      if (!r.ok) throw new Error(String(r.status));
      setEst((await r.json()) as Estimate);
      setState("");
      go(1);
    } catch {
      setState("error");
    }
  }

  const title = ["Cuéntanos la operación", "Esto es lo que está en juego", "Cuánto costaría protegerla", "Prepara tu solicitud", "Tu operación quedó en el panel"][step];

  return (
    <div className="wrap pb-24 pt-8">
      <nav aria-label="Pasos">
        <ol className="flex gap-1.5">
          {STEPS.map((s, i) => {
            const open = i < step && step < 4;
            return (
              <li key={s} className="flex-1" aria-current={i === step ? "step" : undefined}>
                <button type="button" disabled={!open} onClick={() => go(i)} className="w-full pt-2 text-left text-sm disabled:cursor-default" style={{ borderTop: `3px solid ${i <= step ? "var(--ink)" : "var(--line)"}`, color: i === step ? "var(--ink)" : "var(--mut)" }}>
                  <span className={i === step ? "font-semibold" : "hidden sm:inline"}>{i + 1}. {s}</span>
                  {i !== step && <span className="sm:hidden" aria-label={s}>{i + 1}</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
      <h1 ref={head} tabIndex={-1} className="wide mt-8 text-[clamp(1.8rem,4vw,2.9rem)] font-semibold leading-[1.1] outline-none">{title}</h1>

      {step === 0 && <Register {...{ op, setOp, name, setName, today, state, diagnose }} />}
      {step === 1 && est && <Diagnosis op={op} est={est} onNext={() => go(2)} onBack={() => go(0)} />}
      {step === 2 && est && <Price op={op} setCoverage={(coverage) => setOpRaw((o) => ({ ...o, coverage }))} setDeductible={(deductible) => setOpRaw((o) => ({ ...o, deductible }))} est={est} onNext={() => go(3)} onBack={() => go(1)} />}
      {step === 3 && est && (
        <Request
          op={op} est={est} name={name} today={today} onBack={() => go(2)}
          onSave={async (docs, sent) => {
            const label = name.trim() || (op.side === "exportador" ? "Cobro" : "Pago") + " " + money(op.amount, op.currency);
            const id = crypto.randomUUID();
            await commit("Cliente", sent ? "solicitud enviada" : "operación guardada", `${label}, ${pct(op.coverage)} protegido`, (r) => [
              ...r, { id, name: label, op, due: addDays(today, op.days), status: sent ? "Contacto preparado" : "Simulada", cost: local(op).indicative.total, docs },
            ]);
            setSavedName(label);
            go(4);
          }}
        />
      )}
      {step === 4 && (
        <div className="mt-6 max-w-[62ch]">
          <p className="text-lg" style={{ color: "var(--mut)" }}>
            <b style={{ color: "var(--ink)" }}>{savedName}</b> aparece en tu panel con sus días restantes, documentos y alertas. No hay ninguna protección contratada.
          </p>
          {!persisted && <p className="mt-3" style={{ color: "var(--bad-ink)" }}>Tu navegador no permite guardar datos: la operación se perderá al cerrar la página.</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/panel" className="btn">Ver el panel</Link>
            <button className="btn btn-2" onClick={() => { setEst(null); setName(""); go(0); }}>Simular otra</button>
          </div>
        </div>
      )}
    </div>
  );
}

const local = (op: OperationInput) => analyze(op);

function Register({ op, setOp, name, setName, today, state, diagnose }: {
  op: OperationInput; setOp: (p: Partial<OperationInput>) => void; name: string; setName: (s: string) => void; today: string; state: string; diagnose: () => Promise<void>;
}) {
  const exp = op.side === "exportador";
  const setDate = (v: string) => {
    if (!v) return;
    const d = daysLeft(v, today);
    if (d >= 1 && d <= 365) setOp({ days: d });
  };
  return (
    <form className="mt-8 grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]" onSubmit={(e) => { e.preventDefault(); void diagnose(); }}>
      <div className="grid max-w-[40rem] gap-6">
        <Segmented label="Tipo de operación" value={op.side} onChange={(side) => setOp({ side })} options={[{ value: "exportador", label: "Voy a cobrar" }, { value: "importador", label: "Voy a pagar" }]} />
        <div>
          <label htmlFor="op" className="field-label">Nombre de la operación (opcional)</label>
          <div className="field"><input id="op" className="text" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder={exp ? "Ejemplo: autopartes a Texas" : "Ejemplo: maquinaria de Shenzhen"} /></div>
        </div>
        <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_8rem]">
          <NumberField label="Monto" value={op.amount} min={1_000} max={1e9} decimals={2} onChange={(amount) => setOp({ amount })} />
          <div>
            <label htmlFor="divisa" className="field-label">Divisa</label>
            <div className="field"><select id="divisa" value={op.currency} onChange={(e) => setOp({ currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          </div>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <Segmented label="Plazo" value={op.days} onChange={(days) => setOp({ days })} options={TERMS.map((v) => ({ value: v, label: `${v} días` }))} />
          <div>
            <label htmlFor="fecha" className="field-label">{exp ? "Fecha de cobro" : "Fecha de pago"}</label>
            <div className="field"><input id="fecha" type="date" value={today ? addDays(today, op.days) : ""} min={today ? addDays(today, 1) : undefined} max={today ? addDays(today, 365) : undefined} onChange={(e) => setDate(e.target.value)} /></div>
            <p className="field-hint">{op.days} días a partir de hoy.</p>
          </div>
        </div>
        <NumberField label="Tipo de cambio de referencia" suffix={`MXN/${op.currency}`} decimals={4} value={op.ref} min={0.01} max={1000} onChange={(ref) => setOp({ ref })}
          hint={op.currency === "USD" ? "El que usaste para fijar tu precio. 19.60 es un ejemplo." : `Escribe el tipo de cambio de ${op.currency}: 19.60 es un ejemplo en dólares.`} />
        <Slider label="Parte que quieres proteger" value={op.coverage} min={0} max={1} step={0.05} format={(v) => pct(v)} onChange={(coverage) => setOp({ coverage })} />
        {state === "error" && <p role="alert" style={{ color: "var(--bad-ink)" }}>No se pudo calcular. Revisa tu conexión y vuelve a intentar.</p>}
        <button className="btn w-fit" disabled={state === "cargando"}>{state === "cargando" ? "Calculando…" : "Ver diagnóstico"}</button>
      </div>
      <aside className="h-fit border-t-2 pt-5" style={{ borderColor: "var(--ink)" }}>
        <h2 className="font-semibold">Al tipo de referencia</h2>
        <p className="num mt-2 text-2xl">{mxn(op.amount * op.ref)}</p>
        <p className="mt-1" style={{ color: "var(--mut)" }}>{exp ? "es lo que esperas recibir." : "es lo que esperas pagar."}</p>
        <p className="mt-5 text-sm" style={{ color: "var(--mut)" }}>Para contratar con un proveedor autorizado te pedirán además la factura o pedido, la identificación de la empresa y la documentación que exija ese proveedor.</p>
      </aside>
    </form>
  );
}

function Diagnosis({ op, est, onNext, onBack }: { op: OperationInput; est: Estimate; onNext: () => void; onBack: () => void }) {
  const exp = op.side === "exportador";
  const lo = Math.min(est.range.p5, op.ref) * 0.96;
  const hi = Math.max(est.range.p95, op.ref) * 1.04;
  const [final, setFinal] = useState(exp ? est.range.p5 : est.range.p95);
  const full = useMemo(() => local({ ...op, coverage: 1 }).indicative.total, [op]);
  const part = useMemo(() => local(op).indicative.total, [op]);
  const byTerm = useMemo(() => TERMS.map((days) => {
    const a = local({ ...op, days });
    return { days, loss: Math.max(0, adverseMove(op.side, op.amount, op.ref, exp ? a.range.p5 : a.range.p95)) };
  }), [op, exp]);
  const net = (coverage: number, cost: number, f: number) =>
    -adverseMove(op.side, op.amount, op.ref, f) + indemnity({ side: op.side, amount: op.amount, coverage, protected: op.ref, deductible: op.deductible ?? 0, limit: COVER_LIMIT }, f) - cost;
  const grid = Array.from({ length: 81 }, (_, i) => lo + ((hi - lo) * i) / 80);
  const line = (c: number, cost: number) => grid.map((f) => [f, net(c, cost, f)] as [number, number]);
  const bad = exp ? est.range.p5 : est.range.p95;
  const loss = Math.max(0, adverseMove(op.side, op.amount, op.ref, bad));
  const partial = op.coverage > 0 && op.coverage < 1;
  const maxT = Math.max(...byTerm.map((t) => t.loss), 1);
  const rows: [string, number, number][] = [["Sin protección", 0, 0], ...(partial ? [[`Parcial, ${pct(op.coverage)}`, op.coverage, part] as [string, number, number]] : []), ["Total, 100%", 1, full]];

  return (
    <div className="mt-5">
      <p className="max-w-[62ch] text-xl leading-relaxed">
        En 5 de cada 100 escenarios, el {op.currency} termina en <b className="num font-medium">{rate(bad)}</b> o {exp ? "menos" : "más"}. Ahí {exp ? "recibirías" : "pagarías"} al menos{" "}
        <b className="num font-medium">{mxn(loss)}</b> {exp ? "menos de lo esperado" : "más de lo previsto"}.
      </p>
      <p className="mt-2 text-sm" style={{ color: "var(--mut)" }}><Source est={est} /></p>

      <div className="mt-8 grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
        <div>
          <LineChart
            title={exp ? "Cuánto ganas o pierdes al cobrar" : "Cuánto ganas o pierdes al pagar"}
            series={[
              { name: "Sin protección", color: "var(--bare)", points: line(0, 0) },
              { name: op.coverage > 0 ? `Con ${pct(op.coverage)} protegido` : "Con 100% protegido", color: "var(--good)", points: op.coverage > 0 ? line(op.coverage, part) : line(1, full) },
            ]}
            fill={[{ of: 1, to: 0, color: "var(--good)" }]}
            x={{ label: `Tipo de cambio final, MXN/${op.currency}`, fmt: rate }}
            y={{ label: "MXN frente a la referencia, después del costo simulado", fmt: compact }}
            refs={[{ x: op.ref, label: `Referencia ${rate(op.ref)}` }]}
            marker={final} onPick={setFinal} height={340}
          />
          <p className="mt-2 text-sm" style={{ color: "var(--mut)" }}>El área verde es lo que la protección te devuelve, ya sin su costo. Arrastra sobre la gráfica para cambiar el escenario.</p>
        </div>
        <div className="grid gap-9">
          <section>
            <Slider label="Si termina en" value={Math.min(hi, Math.max(lo, final))} min={lo} max={hi} step={(hi - lo) / 200} format={rate} onChange={setFinal} />
            <table className="tbl mt-3">
              <thead><tr><th className="!pl-0">Protección</th><th className="r">Costo</th><th className="r !pr-0">Resultado</th></tr></thead>
              <tbody>{rows.map(([k, c, cost]) => <tr key={k}><th scope="row" className="!pl-0 !font-normal">{k}</th><td className="num r">{fmt(cost)}</td><td className="num r !pr-0">{fmt(net(c, cost, final))}</td></tr>)}</tbody>
            </table>
            <p className="mt-2 text-sm" style={{ color: "var(--mut)" }}>MXN. Negativo es pérdida.</p>
          </section>
          <section>
            <h2 className="font-semibold">Más plazo, más riesgo</h2>
            <p className="text-sm" style={{ color: "var(--mut)" }}>Pérdida en el escenario 5 de cada 100, en MXN.</p>
            <ul className="mt-3 grid gap-2.5">
              {byTerm.map((t) => (
                <li key={t.days} className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-2 text-sm">
                  <span>{t.days} días</span>
                  <span className="flex items-center gap-2"><i className="h-4 rounded-r-[4px]" style={{ width: `${(t.loss / maxT) * 72}%`, background: "var(--bad)" }} /><span className="num">{compact(t.loss)}</span></span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      <Nav onBack={onBack} onNext={onNext} next="Ver cuánto cuesta" />
    </div>
  );
}

function Price({ op, est, setCoverage, setDeductible, onNext, onBack }: {
  op: OperationInput; est: Estimate; setCoverage: (v: number) => void; setDeductible: (v: number) => void; onNext: () => void; onBack: () => void;
}) {
  const exp = op.side === "exportador";
  const a = useMemo(() => local(op), [op]);
  const [own, setOwn] = useState<number | null>(null);
  const cost = own ?? a.indicative.total;
  const bad = exp ? est.range.p5 : est.range.p95;
  const loss = Math.max(0, adverseMove(op.side, op.amount, op.ref, bad));
  const paid = indemnity({ side: op.side, amount: op.amount, coverage: op.coverage, protected: op.ref, deductible: op.deductible ?? 0, limit: COVER_LIMIT }, bad);
  const covered = op.amount * op.coverage;
  const facts: [string, string][] = [
    ["Tipo de producto", "Indemnización por índice de tipo de cambio"],
    ["Monto protegido", `${money(covered, op.currency)} de ${money(op.amount, op.currency)}`],
    ["Nivel protegido", `${rate(op.ref)} MXN/${op.currency}`],
    ["Vigencia", `${op.days} días`],
    ["Deducible", op.deductible ? `El primer ${pct(op.deductible)} del movimiento va por tu cuenta` : "Sin deducible"],
    ["Límite", `Paga hasta ${pct(COVER_LIMIT)} del nivel protegido`],
    ["Exclusiones", "Las define el contrato del proveedor"],
    ["Proveedor responsable", "Ninguno conectado"],
  ];
  return (
    <div className="mt-5">
      <p className="max-w-[62ch]"><span className="tag !whitespace-normal" data-tone="warn">Estimación con supuestos. No es una cotización contractual</span></p>
      <div className="mt-8 grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <p style={{ color: "var(--mut)" }}>{own === null ? "Costo simulado" : "Costo que escribiste"}</p>
          <p className="num mt-1 text-[clamp(2.2rem,5vw,3.4rem)] leading-none">{mxn(cost)}</p>
          <p className="mt-3" style={{ color: "var(--mut)" }}>
            {covered > 0 ? `${pct(cost / (covered * op.ref), 1)} del valor protegido. Si el tipo de cambio no se mueve en tu contra, normalmente no se devuelve.` : "Elige un porcentaje mayor que cero para estimar el costo."}
          </p>
          <div className="mt-8 grid gap-6">
            <Slider label="Parte protegida" value={op.coverage} min={0} max={1} step={0.05} format={(v) => pct(v)} onChange={(v) => { setOwn(null); setCoverage(v); }} />
            <Slider label="Deducible" value={op.deductible ?? 0} min={0} max={0.05} step={0.005} format={(v) => pct(v, 1)} onChange={(v) => { setOwn(null); setDeductible(v); }} hint="Con más deducible baja el costo y sube lo que absorbes." />
            <div>
              <NumberField label="Usar otro costo" prefix="MXN" value={Math.round(cost)} min={0} max={1e10} onChange={(v) => { if (Math.round(v) !== Math.round(cost)) setOwn(v); }} hint="Solo como supuesto, por ejemplo si tu banco ya te dio un precio." />
              {own !== null && <button type="button" className="link mt-2 text-sm" onClick={() => setOwn(null)}>Volver al costo simulado</button>}
            </div>
          </div>
        </div>
        <div>
          <dl className="border-t" style={{ borderColor: "var(--strong)" }}>
            {facts.map(([k, v]) => <div key={k} className="grid gap-x-6 border-b py-3 sm:grid-cols-[11rem_minmax(0,1fr)]" style={{ borderColor: "var(--line)" }}><dt style={{ color: "var(--mut)" }}>{k}</dt><dd>{v}</dd></div>)}
          </dl>
        </div>
      </div>

      <section className="mt-12 rounded-xl p-5 sm:p-7" style={{ background: "var(--sunken)" }}>
        <h2 className="text-lg font-semibold">Si termina en {rate(bad)}, el escenario 5 de cada 100</h2>
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4">
          {[["Pérdida sin protección", loss], ["Pagaría la protección", paid], ["Pérdida residual", loss - paid], ["Residual más costo", loss - paid + cost]].map(([k, v]) => (
            <div key={k as string}><dt className="text-sm" style={{ color: "var(--mut)" }}>{k}</dt><dd className="num mt-1 text-lg sm:text-xl">{mxn(v as number)}</dd></div>
          ))}
        </dl>
      </section>

      <section className="mt-12">
        <h2 className="text-lg font-semibold">Compara con otros instrumentos</h2>
        <p className="mt-1 text-sm" style={{ color: "var(--mut)" }}>Misma parte protegida, en MXN. La pérdida en cola es el promedio del 2.5% peor de los escenarios, ya con costos; negativa es ganancia.</p>
        <div className="scroll-x mt-3">
          <table className="tbl min-w-[40rem]">
            <thead><tr><th className="!pl-0">Instrumento</th><th className="r">Costo</th><th className="r">Margen o garantía</th><th className="r">Pérdida en cola</th></tr></thead>
            <tbody>{a.strategies.map((s) => <tr key={s.id}><th scope="row" className="!pl-0">{s.name}<span className="block text-sm font-normal" style={{ color: "var(--mut)" }}>{s.note}</span></th><td className="num r">{fmt(s.cost)}</td><td className="num r">{fmt(s.margin)}</td><td className="num r">{fmt(s.cvar)}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <details className="mt-8">
        <summary className="link w-fit">De dónde sale el costo simulado</summary>
        <table className="tbl mt-3 max-w-[40rem]"><tbody>{a.indicative.lines.map((l) => <tr key={l.label}><th scope="row" className="!pl-0 !font-normal">{l.label}<span className="block text-sm" style={{ color: "var(--mut)" }}>{l.why}</span></th><td className="num r">{fmt(l.value)}</td></tr>)}</tbody></table>
      </details>
      <Nav onBack={onBack} onNext={onNext} next="Preparar solicitud" />
    </div>
  );
}

function Request({ op, est, name, today, onBack, onSave }: {
  op: OperationInput; est: Estimate; name: string; today: string; onBack: () => void; onSave: (docs: Doc[], sent: boolean) => Promise<void>;
}) {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [c, setC] = useState({ name: "", company: "", email: "", consent: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  // Si el sitio no tiene destino configurado, no se pide enviar algo que va a fallar.
  const [canSend, setCanSend] = useState(false);
  useEffect(() => {
    fetch("/api/health").then((r) => r.json()).then((h: { contactConfigured?: boolean }) => setCanSend(Boolean(h.contactConfigured))).catch(() => {});
  }, []);

  async function addFiles(l: FileList | null) {
    for (const f of [...(l ?? [])]) {
      if (f.size > 15_000_000) {
        setMsg(`${f.name} pesa más de 15 MB.`);
        continue;
      }
      const h = await crypto.subtle.digest("SHA-256", await f.arrayBuffer());
      const sha256 = [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
      setDocs((d) => (d.some((x) => x.sha256 === sha256) ? d : [...d, { name: f.name.slice(0, 120), sha256 }]));
    }
  }
  const pack = () => ({ kind: "solicitud_simulada", contact: { name: c.name, company: c.company, email: c.email }, operation: { ...op, name, due: addDays(today, op.days) }, estimate: local(op).indicative.total, model: est.model, docs });

  async function send() {
    const p = parseContact(c);
    setErrors(p.ok ? {} : p.errors);
    setMsg("");
    if (!p.ok) return;
    setBusy(true);
    try {
      const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contact: p.value, operation: op }) });
      const d = (await r.json()) as { sent?: boolean; reason?: string; error?: string };
      if (d.sent) return await onSave(docs, true);
      setMsg(`${d.reason ?? d.error ?? "No se pudo enviar."} Nada se envió. Descarga tu solicitud y guárdala.`);
    } catch {
      setMsg("No hubo conexión. Nada se envió.");
    } finally {
      setBusy(false);
    }
  }
  function download() {
    const u = URL.createObjectURL(new Blob([JSON.stringify(pack(), null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = u;
    a.download = `solicitud-paymex-${today}.json`;
    a.click();
    URL.revokeObjectURL(u);
  }
  const field = (k: "name" | "company" | "email", label: string, auto: string, type = "text") => (
    <div>
      <label htmlFor={k} className="field-label">{label}</label>
      <div className="field" data-bad={errors[k] ? "" : undefined}><input id={k} className="text" type={type} autoComplete={auto} maxLength={160} value={c[k]} aria-invalid={Boolean(errors[k])} aria-describedby={errors[k] ? k + "e" : undefined} onChange={(e) => setC({ ...c, [k]: e.target.value })} /></div>
      {errors[k] && <p id={k + "e"} className="field-error">{errors[k]}</p>}
    </div>
  );

  return (
    <div className="mt-5">
      <p className="max-w-[62ch] text-lg" style={{ color: "var(--mut)" }}>
        Todavía no puedes contratar ni pagar: falta un proveedor autorizado. Puedes {canSend ? "dejar listo el expediente y pedir que te contacten." : "dejar listo el expediente y descargarlo."}
      </p>
      <div className="mt-8 grid items-start gap-x-16 gap-y-12 lg:grid-cols-2">
        <section>
          <h2 className="text-xl font-semibold">Documentos</h2>
          <p className="mt-1" style={{ color: "var(--mut)" }}>El archivo no sale de tu equipo. Guardamos en tu navegador su nombre y su huella SHA-256 para comprobar después que no cambió.</p>
          <input ref={file} type="file" multiple accept=".pdf,.xml,.png,.jpg,.jpeg" className="sr-only" tabIndex={-1} aria-label="Factura o evidencia" onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }} />
          <button className="btn btn-2 mt-4" onClick={() => file.current?.click()}>Agregar factura o evidencia</button>
          <ul className="mt-4">
            {docs.map((d) => (
              <li key={d.sha256} className="flex items-center justify-between gap-4 border-b py-2.5" style={{ borderColor: "var(--line)" }}>
                <span className="min-w-0"><span className="block truncate">{d.name}</span><span className="num text-sm" style={{ color: "var(--mut)" }}>{d.sha256.slice(0, 16)}</span></span>
                <button className="link text-sm" onClick={() => setDocs((l) => l.filter((x) => x !== d))}>Quitar</button>
              </li>
            ))}
          </ul>
          <h2 className="mt-9 text-xl font-semibold">Lo que falta para contratar</h2>
          <ul className="mt-3 grid gap-2">
            {["Validación de identidad de la empresa", "Cotización de un proveedor autorizado", "Aceptación del contrato", "Pago de la prima al proveedor", "Confirmación de cobertura"].map((t) => <li key={t} className="flex flex-wrap items-center justify-between gap-3">{t}<span className="tag" data-tone="warn">No disponible</span></li>)}
          </ul>
        </section>
        <form className="grid gap-5" noValidate onSubmit={(e) => { e.preventDefault(); if (canSend) void send(); }}>
          <h2 className="text-xl font-semibold">{canSend ? "Pedir contacto" : "Datos para la solicitud"}</h2>
          {!canSend && <p style={{ color: "var(--mut)" }}>El envío en línea aún no está activado. Tus datos se quedan en el archivo que descargues.</p>}
          {field("name", "Nombre", "name")}
          {field("company", "Empresa", "organization")}
          {field("email", "Correo", "email", "email")}
          {canSend && <div>
            <label className="flex gap-3"><input type="checkbox" className="mt-1 size-4 flex-none accent-[var(--act)]" checked={c.consent} onChange={(e) => setC({ ...c, consent: e.target.checked })} /><span>Acepto que usen estos datos para contactarme sobre esta operación. Entiendo que es una simulación.</span></label>
            {errors.consent && <p className="field-error">{errors.consent}</p>}
          </div>}
          {msg && <p role="alert" className="rounded-lg p-4" style={{ background: "var(--sunken)" }}>{msg}</p>}
          <div className="flex flex-wrap gap-3">
            {canSend && <button className="btn" disabled={busy}>{busy ? "Enviando…" : "Enviar solicitud"}</button>}
            <button type="button" className={canSend ? "btn btn-2" : "btn"} onClick={download}>Descargar solicitud</button>
          </div>
          <p className="border-t pt-5" style={{ borderColor: "var(--line)" }}>
            <button type="button" className="link font-medium" onClick={() => void onSave(docs, false)}>{canSend ? "Guardar en mi panel sin enviar" : "Guardar en mi panel"}</button>
          </p>
        </form>
      </div>
      <Nav onBack={onBack} />
    </div>
  );
}

function Source({ est }: { est: Estimate }) {
  return <>Simulación con volatilidad supuesta de {pct(est.assumptions.vol)}, calculada por {est.source === "motor-a" ? "el motor Paymex A" : "la copia local del motor"} el {new Date(est.calculatedAt).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })}</>;
}

function Nav({ onBack, onNext, next }: { onBack: () => void; onNext?: () => void; next?: string }) {
  return (
    <div className="mt-12 flex flex-wrap gap-3 border-t pt-6" style={{ borderColor: "var(--line)" }}>
      {onNext && <button className="btn" onClick={onNext}>{next}</button>}
      <button className="btn btn-2" onClick={onBack}>Atrás</button>
    </div>
  );
}
