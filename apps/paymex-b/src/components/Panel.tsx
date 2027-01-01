"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { alertsFor, daysLeft, isoDay, totals, type OpRecord } from "@/lib/records";
import { useStore } from "@/lib/store";
import { adverseMove } from "@/shared/quant/fx";
import { compact, fmt, money, mxn, pct, rate } from "@/shared/quant/format";
import { firstBroken } from "@/shared/security/audit";
import { can, ROLES, type Role } from "@/shared/security/permissions";
import { Segmented, Slider } from "@/shared/ui/Controls";

const dateFmt = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" });

export function Panel() {
  const { state, commit, reset, persisted } = useStore();
  const [role, setRole] = useState<Role>("Cliente");
  const [today, setToday] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [check, setCheck] = useState("");
  const [shock, setShock] = useState(-0.1);
  useEffect(() => setToday(isoDay(new Date())), []);
  const records = useMemo(() => [...(state?.records ?? [])].sort((a, b) => a.due.localeCompare(b.due)), [state]);
  if (!state || !today) return <div className="wrap min-h-[70svh] pt-12" aria-busy="true"><h1 className="wide text-3xl font-semibold">Panel de operaciones</h1><p className="mt-3" style={{ color: "var(--mut)" }}>Cargando tus operaciones…</p></div>;

  const t = totals(records);
  const alerts = alertsFor(records, today);
  const pending = records.filter((r) => r.status === "Contacto preparado" || r.status === "Analizada").length;
  const demo = records.some((r) => r.demo);
  const impact = records.reduce((a, r) => a - adverseMove(r.op.side, r.op.amount, r.op.ref, r.op.ref * (1 + shock)), 0);
  const set = (r: OpRecord, status: OpRecord["status"], action: string) => commit(role, action, r.name, (l) => l.map((x) => (x.id === r.id ? { ...x, status } : x)));

  return (
    <div className="wrap pb-24 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div>
          <h1 className="wide text-[clamp(1.8rem,4vw,2.9rem)] font-semibold leading-[1.1]">Panel de operaciones</h1>
          <p className="mt-2 max-w-[60ch]" style={{ color: "var(--mut)" }}>Se guarda solo en este navegador. {demo && "Las operaciones marcadas como Demo son inventadas."}</p>
        </div>
        <div className="w-full lg:w-auto"><Segmented label="Ver como (demo de permisos, sin inicio de sesión)" value={role} onChange={setRole} options={ROLES.map((r) => ({ value: r, label: r }))} /></div>
      </div>
      {!persisted && <p role="alert" className="mt-4" style={{ color: "var(--bad-ink)" }}>Tu navegador no permite guardar: los cambios se perderán al cerrar.</p>}

      <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-6 border-y py-6 lg:grid-cols-4" style={{ borderColor: "var(--strong)" }}>
        {[
          ["Exposición total", mxn(t.gross), `${compact(t.receivable)} por cobrar, ${compact(t.payable)} por pagar`],
          ["Cobertura contratada", mxn(0), "Ningún proveedor conectado"],
          ["Solicitudes pendientes", String(pending), "En espera de un proveedor"],
          ["Próximo vencimiento", records[0] ? `${daysLeft(records[0].due, today)} días` : "Ninguno", records[0]?.name ?? ""],
        ].map(([k, v, s]) => (
          <div key={k}><dt className="text-sm" style={{ color: "var(--mut)" }}>{k}</dt><dd className="num mt-1 text-[clamp(1.1rem,2.1vw,1.5rem)]">{v}</dd><dd className="mt-0.5 text-sm" style={{ color: "var(--mut)" }}>{s}</dd></div>
        ))}
      </dl>

      <div className="mt-12 grid items-start gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Operaciones activas</h2>
            {can(role, "crear") && <Link href="/simular" className="btn btn-2">Nueva operación</Link>}
          </div>
          {!records.length && <p className="mt-4" style={{ color: "var(--mut)" }}>Aún no hay operaciones. <Link href="/simular" className="link">Simula la primera</Link> o <button className="link" onClick={reset}>carga el ejemplo</button>.</p>}
          <ul className="mt-4 border-t" style={{ borderColor: "var(--strong)" }}>
            {records.map((r) => {
              const left = daysLeft(r.due, today);
              const on = open === r.id;
              return (
                <li key={r.id} className="border-b" style={{ borderColor: "var(--line)" }}>
                  <button aria-expanded={on} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-x-5 gap-y-1 py-4 text-left" onClick={() => setOpen(on ? null : r.id)}>
                    <span className="font-semibold">{r.name} {r.demo && <span className="tag ml-1">Demo</span>}</span>
                    <span className="num">{money(r.op.amount, r.op.currency)}</span>
                    <span className="text-sm" style={{ color: "var(--mut)" }}>{r.op.side === "exportador" ? "Cobro" : "Pago"} el {dateFmt(r.due)}</span>
                    <span className="text-right text-sm" style={{ color: left <= 15 ? "var(--bad-ink)" : "var(--mut)" }}>{left < 0 ? "Vencida" : left === 0 ? "Vence hoy" : `${left} días`}</span>
                  </button>
                  {on && (
                    <div className="pb-6">
                      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-lg p-4 sm:grid-cols-4" style={{ background: "var(--sunken)" }}>
                        {[["Estado", r.status], ["Referencia", rate(r.op.ref)], ["Protección simulada", pct(r.op.coverage)], ["Costo simulado", mxn(r.cost)]].map(([k, v]) => <div key={k}><dt className="text-sm" style={{ color: "var(--mut)" }}>{k}</dt><dd className="mt-0.5">{v}</dd></div>)}
                      </dl>
                      <h3 className="mt-5 font-semibold">Documentos</h3>
                      {r.docs.length ? <ul className="mt-1">{r.docs.map((d) => <li key={d.name + d.sha256} className="flex justify-between gap-4 py-1"><span className="truncate">{d.name}</span><span className="num text-sm" style={{ color: "var(--mut)" }}>{d.sha256.slice(0, 12)}</span></li>)}</ul> : <p className="mt-1" style={{ color: "var(--mut)" }}>Sin documentos.</p>}
                      <h3 className="mt-5 font-semibold">Liquidación</h3>
                      <p className="mt-1" style={{ color: "var(--mut)" }}>No hay contrato vigente, así que no hay nada que liquidar ni reclamar. Con un proveedor conectado, aquí verías el tipo de cambio de cierre, el pago y el plazo de reclamación.</p>
                      <div className="mt-5 flex flex-wrap gap-3">
                        {can(role, "solicitar") && r.status === "Simulada" && <button className="btn" onClick={() => void set(r, "Contacto preparado", "solicitud preparada")}>Marcar para solicitud</button>}
                        {can(role, "analizar") && r.status === "Contacto preparado" && <button className="btn" onClick={() => void set(r, "Analizada", "análisis registrado")}>Registrar análisis</button>}
                        {can(role, "aprobar") && r.status === "Analizada" && <button className="btn" onClick={() => void set(r, "Aprobada en demo", "aprobación de demostración")}>Aprobar en la demo</button>}
                        {can(role, "borrar") && <button className="btn btn-2" onClick={() => void commit(role, "operación borrada", r.name, (l) => l.filter((x) => x.id !== r.id))}>Borrar</button>}
                        {role === "Auditor" && <p style={{ color: "var(--mut)" }}>El auditor solo consulta.</p>}
                        {role === "Analista" && r.status !== "Contacto preparado" && <p style={{ color: "var(--mut)" }}>El analista actúa cuando el cliente marca la operación para solicitud.</p>}
                        {role === "Aprobador" && r.status !== "Analizada" && <p style={{ color: "var(--mut)" }}>Solo puedes aprobar operaciones ya analizadas.</p>}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <div className="grid gap-12">
          <section>
            <h2 className="text-xl font-semibold">Alertas</h2>
            {alerts.length ? <ul className="mt-3 grid gap-2.5">{alerts.map((a) => <li key={a.id}><span className="tag !items-start !whitespace-normal !bg-transparent !p-0 !text-base !font-normal before:mt-[0.5em]" data-tone={a.tone}>{a.text}</span></li>)}</ul> : <p className="mt-3" style={{ color: "var(--mut)" }}>Nada pendiente.</p>}
          </section>
          <section>
            <h2 className="text-xl font-semibold">¿Y si todo se mueve?</h2>
            <div className="mt-3"><Slider label="Cambio en todas las divisas" value={shock} min={-0.2} max={0.2} step={0.01} format={(v) => (v > 0 ? "+" : "") + pct(v)} onChange={setShock} /></div>
            <p className="mt-2">Tus operaciones {impact >= 0 ? "valdrían" : "perderían"} <b className="num font-medium">{mxn(Math.abs(impact))}</b>{impact >= 0 ? " más" : ""}. Cobros y pagos se compensan.</p>
          </section>
        </div>
      </div>

      <section className="mt-16">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Historial de auditoría</h2>
          {can(role, "ver_bitacora") && state.log.length > 0 && (
            <button className="btn btn-2" onClick={() => void firstBroken(state.log).then((n) => setCheck(n === null ? `Íntegro: ${state.log.length} registros verificados` : `Alterado en el registro ${n}`))}>Verificar integridad</button>
          )}
        </div>
        {!can(role, "ver_bitacora") ? (
          <p className="mt-3" style={{ color: "var(--mut)" }}>El cliente no ve la bitácora. Cambia a Analista, Aprobador o Auditor.</p>
        ) : state.log.length === 0 ? (
          <p className="mt-3" style={{ color: "var(--mut)" }}>Sin registros todavía. Cada cambio quedará aquí con hora y huella.</p>
        ) : (
          <>
            {check && <p role="status" className="mt-3"><span className="tag" data-tone={check.startsWith("Í") ? "good" : "bad"}>{check}</span></p>}
            <div className="scroll-x mt-3">
              <table className="tbl min-w-[44rem]">
                <thead><tr><th className="!pl-0">N.º</th><th>Hora</th><th>Rol</th><th>Acción</th><th>Detalle</th><th>Huella</th></tr></thead>
                <tbody>{[...state.log].reverse().map((e) => <tr key={e.n}><td className="num !pl-0">{fmt(e.n)}</td><td>{new Date(e.at).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "medium" })}</td><td>{e.actor}</td><td>{e.action}</td><td>{e.detail}</td><td className="num" style={{ color: "var(--mut)" }}>{e.hash.slice(0, 12)}</td></tr>)}</tbody>
              </table>
            </div>
          </>
        )}
      </section>
      <p className="mt-12 text-sm" style={{ color: "var(--mut)" }}>
        Los roles muestran la separación de funciones. En producción deben aplicarse en el servidor con identidad verificada y MFA.{" "}
        <button className="link" onClick={() => { reset(); setCheck(""); setOpen(null); }}>Borrar mis datos y volver al ejemplo</button>
      </p>
    </div>
  );
}
