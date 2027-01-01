"use client";

import { useMemo, useRef, useState } from "react";
import { cohorts, parseClients, renewals, retentionAt, revenue, TEMPLATE, type Client } from "@/lib/cohorts";
import { PMF, REPORTED } from "@/lib/metrics";
import { pct } from "@/shared/quant/format";
import { Info, Origin } from "./Source";

const today = () => new Date().toLocaleDateString("sv-SE");
const DAYS = [30, 60, 90, 180];
const month = (m: string) => new Intl.DateTimeFormat("es-MX", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(m + "-01"));

/** Panel PMF y cohortes. El archivo se lee en memoria: no se envía ni se guarda. */
export function Cohorts() {
  const [clients, setClients] = useState<Client[]>([]);
  const [error, setError] = useState<string>();
  const input = useRef<HTMLInputElement>(null);
  const day = today();
  const m = useMemo(() => ({ table: cohorts(clients, day), at: DAYS.map((d) => retentionAt(clients, d, day)), money: revenue(clients), renew: renewals(clients) }), [clients, day]);
  const has = clients.length > 0;
  const elig = m.renew.reduce((a, r) => a + r.eligible, 0);
  const measured: Record<string, number | null> = {
    "Retención a 90 días": m.at[2].rate,
    "Renovación": elig ? m.renew.reduce((a, r) => a + r.renewed, 0) / elig : null,
  };
  const load = async (f?: File) => {
    if (!f) return;
    if (f.size > 2_000_000) return setError("El archivo pesa más de 2 MB.");
    const r = parseClients(await f.text(), day);
    setError(r.error);
    if (!r.error) setClients(r.clients);
  };
  const stat = (v: number | null | undefined) => (v === null || v === undefined ? <span style={{ color: "var(--mut)" }}>Por medir</span> : <span className="num">{pct(v, 1)}</span>);
  const width = m.table[0]?.cells.length ?? 7;
  return (
    <>
      <section className="wrap mt-14" aria-labelledby="pmf">
        <h2 id="pmf" className="h2">Señales de product-market fit</h2>
        <p className="mt-4 max-w-[68ch] text-lg" style={{ color: "var(--mut)" }}>Tener 52 usuarios/clientes no lo demuestra. Lo demuestra que vuelvan, renueven, gasten más y recomienden.</p>
        <div className="scroll-x mt-6" tabIndex={0} role="region" aria-label="Indicadores de product-market fit">
          <table className="tbl max-sm:[&_td]:px-1.5 max-sm:[&_th]:px-1.5">
            <thead><tr><th>Indicador</th><th>Hoy</th><th>Objetivo a 6 meses</th></tr></thead>
            <tbody>{PMF.map((p) => {
              const v = measured[p.name];
              return (
                <tr key={p.name}>
                  <th scope="row" className="font-semibold"><span className="flex items-center">{p.name}<Info about={p.name.toLowerCase()}>{p.formula}.</Info></span></th>
                  <td>{v === null || v === undefined ? <Origin kind="medir" /> : <><span className="num">{pct(v, 1)}</span> <span className="text-sm" style={{ color: "var(--mut)" }}>de tu archivo</span></>}</td>
                  <td>{p.target ? <span className="num">{p.target}</span> : <span style={{ color: "var(--mut)" }}>Por fijar</span>}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
        <p className="mt-4 max-w-[74ch] text-sm" style={{ color: "var(--mut)" }}>Los objetivos son de gestión, propuestos. No son referencias universales ni datos observados de Pay Mex. En venta a empresas, medir por contrato y cohorte puede decir más que una tasa mensual simple.</p>
      </section>

      <section className="wrap mt-24" aria-labelledby="cohortes">
        <div className="grid items-end gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <h2 id="cohortes" className="h2">Cohortes de clientes</h2>
            <p className="mt-4 max-w-[62ch] text-lg" style={{ color: "var(--mut)" }}>
              {has ? `${clients.length} clientes en tu archivo, agrupados por el mes de su primer pago.` : "Agrupa a los clientes por el mes de su primer pago y mira cuántos siguen después. Falta cargar las fechas de los 52."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <input ref={input} type="file" accept=".csv,text/csv" className="sr-only" tabIndex={-1} aria-label="Archivo CSV de clientes" onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ""; }} />
            <button type="button" className="btn" onClick={() => input.current?.click()}>Cargar archivo CSV</button>
            <a className="btn btn-2" download="paymex-safe-clientes.csv" href={"data:text/csv;charset=utf-8," + encodeURIComponent(TEMPLATE)}>Descargar plantilla</a>
            {has && <button type="button" className="btn btn-2" onClick={() => setClients([])}>Quitar datos</button>}
          </div>
        </div>
        {error && <p role="alert" className="field-error mt-4 text-base">No se cargó el archivo. {error}</p>}
        {has && clients.length !== REPORTED.clients && <p className="mt-4"><span className="tag" data-tone="warn">Tu archivo trae {clients.length} y lo reportado son {REPORTED.clients}. Falta conciliar.</span></p>}

        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
          <div className="scroll-x" tabIndex={0} role="region" aria-label="Matriz de cohortes, se desplaza de lado">
            <table className="w-full min-w-[34rem] border-separate text-sm" style={{ borderSpacing: 3 }}>
              <caption className="sr-only">Porcentaje de clientes que siguen activos cada mes después de su primer pago</caption>
              <thead><tr style={{ color: "var(--mut)" }}><th className="p-2 text-left font-medium">Primer pago</th><th className="p-2 text-right font-medium">Clientes</th>{Array.from({ length: width }, (_, k) => <th key={k} className="p-2 font-medium">{k ? `Mes ${k}` : "Inicio"}</th>)}</tr></thead>
              <tbody>
                {has ? m.table.map((c) => (
                  <tr key={c.month}><th scope="row" className="p-2 text-left font-semibold whitespace-nowrap">{month(c.month)}</th><td className="num p-2 text-right">{c.size}</td>
                    {c.cells.map((v, k) => <td key={k} className="num rounded-[4px] p-2 text-center" style={v === null ? { border: "1.5px dashed var(--line)" } : { background: `color-mix(in oklab, var(--ink) ${Math.round(8 + v * 82)}%, white)`, color: v > 0.55 ? "#fff" : "var(--ink)" }}>{v === null ? <span className="sr-only">Aún no toca</span> : pct(v)}</td>)}</tr>
                )) : Array.from({ length: 6 }, (_, r) => (
                  <tr key={r} aria-hidden="true"><th className="p-2 text-left font-medium" style={{ color: "var(--mut)" }}>Por medir</th><td className="p-2" />{Array.from({ length: width }, (_, k) => <td key={k} className="h-9 rounded-[4px]" style={{ border: k + r < width ? "1.5px dashed var(--strong)" : undefined }} />)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <dl className="content-start">
            {DAYS.map((d, i) => (
              <div key={d} className="flex items-baseline justify-between gap-4 border-b py-2.5" style={{ borderColor: "var(--line)" }}>
                <dt>Retención de clientes a {d} días</dt><dd className="text-right">{stat(m.at[i].rate)}{has && m.at[i].eligible > 0 && <span className="block text-sm" style={{ color: "var(--mut)" }}>{m.at[i].kept} de {m.at[i].eligible}</span>}</dd>
              </div>
            ))}
            {([
              ["Churn de clientes", "Clientes cancelados ÷ clientes del archivo, acumulado.", has ? clients.filter((c) => !c.active).length / clients.length : null],
              ["Retención de ingresos", "MRR inicial que se conserva, sin contar aumentos. Requiere MRR en todos los clientes.", m.money?.gross],
              ["Churn de ingresos", "MRR perdido por cancelaciones y reducciones ÷ MRR inicial.", m.money?.churn],
              ["Retención neta (NRR)", "MRR actual ÷ MRR inicial, con aumentos, reducciones y cancelaciones.", m.money?.net],
            ] as const).map(([n, f, v]) => (
              <div key={n} className="flex items-baseline justify-between gap-4 border-b py-2.5" style={{ borderColor: "var(--line)" }}><dt className="flex items-center">{n}<Info about={n.toLowerCase()}>{f}</Info></dt><dd>{stat(v)}</dd></div>
            ))}
            {(has ? m.renew : [{ type: "", eligible: 0, renewed: 0, rate: null }]).map((r) => (
              <div key={r.type} className="flex items-baseline justify-between gap-4 border-b py-2.5" style={{ borderColor: "var(--line)" }}><dt>Renovación{r.type ? `: ${r.type}` : " por tipo de contrato"}</dt><dd>{stat(r.rate)}</dd></div>
            ))}
          </dl>
        </div>
        <p className="mt-5 max-w-[74ch] text-sm" style={{ color: "var(--mut)" }}>El archivo se lee aquí mismo: no se envía ni se guarda, y desaparece al recargar. Usa un id interno en vez del nombre del cliente. Las casillas punteadas son meses que aún no ocurren para toda la cohorte o datos que faltan.</p>
      </section>
    </>
  );
}
