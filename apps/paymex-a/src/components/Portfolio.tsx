"use client";

import { useMemo, useState } from "react";
import { netExposure, type Operation } from "@/shared/quant/portfolio";
import { DEMO_MARKET, type Side } from "@/shared/quant/fx";
import { buildEngine, DEFAULT_POLICY, DEMO_COSTS, evaluate } from "@/shared/quant/hedge";
import { DEFAULT_SPEC } from "@/shared/quant/scenarios";
import { compact, fmt, mxn, pct } from "@/shared/quant/format";
import { NumberField, Segmented, Slider } from "@/shared/ui/Controls";
import { equilibrium } from "@/lib/stackelberg";
import { useDesk } from "./Desk";

const DEMO: Operation[] = [
  { id: "1", name: "Autopartes a Texas", side: "exportador", currency: "USD", amount: 620_000, days: 28, ref: 19.6 },
  { id: "2", name: "Acero de Ohio", side: "importador", currency: "USD", amount: 410_000, days: 25, ref: 19.6 },
  { id: "3", name: "Aguacate a Los Ángeles", side: "exportador", currency: "USD", amount: 350_000, days: 55, ref: 19.6 },
  { id: "4", name: "Maquinaria de Shenzhen", side: "importador", currency: "USD", amount: 780_000, days: 58, ref: 19.6 },
  { id: "5", name: "Muebles a Chicago", side: "exportador", currency: "USD", amount: 290_000, days: 85, ref: 19.6 },
];

export function Portfolio() {
  const { market } = useDesk();
  const [ops, setOps] = useState(DEMO);
  const [name, setName] = useState("");
  const [side, setSide] = useState<Side>("exportador");
  const [amount, setAmount] = useState(200_000);
  const [days, setDays] = useState(45);
  const [lambda, setLambda] = useState(0.15);
  const n = useMemo(() => netExposure(ops), [ops]);

  // Riesgo por unidad a 60 días, para el juego entre estructurador y cliente.
  const tail = useMemo(() => {
    const e = buildEngine({ side: "exportador", amount: 1, days: 60, ref: market.spot }, market, DEMO_COSTS, { ...DEFAULT_SPEC, paths: 2000 });
    return evaluate(e, { forward: 0, opcion: 0, futuro: 0 }, DEFAULT_POLICY).cvar / market.spot;
  }, [market]);
  const game = equilibrium({ tailRisk: tail, lambda, cost: 0.01 });
  const max = Math.max(1, ...n.buckets.map((b) => Math.max(b.receivable, b.payable)));

  return (
    <div className="wrap pb-20 pt-10 lg:pt-14">
      <h1 className="wide max-w-[26ch] text-[clamp(1.8rem,3.8vw,2.8rem)] font-semibold leading-[1.1]">Antes de pagar cobertura, compensa lo que ya tienes</h1>
      <p className="mt-4 max-w-[66ch] text-lg leading-relaxed" style={{ color: "var(--mut)" }}>
        Un cobro y un pago en dólares dentro de la misma ventana se anulan entre sí. Solo el resto necesita un instrumento.
      </p>

      <div className="mt-10 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="grid min-w-0 gap-6">
          <section className="panel p-5 sm:p-7">
            <p className="text-[clamp(1.1rem,1.9vw,1.4rem)] leading-snug">
              De <b className="num font-medium">USD {fmt(n.gross)}</b> en operaciones, <b className="num font-medium">USD {fmt(n.netted * 2)}</b> se compensan solos.
              Quedan <b className="num font-medium">USD {fmt(n.residual)}</b> por cubrir.
            </p>
            <div className="mt-7 grid gap-7">
              {n.buckets.map((b) => (
                <div key={b.label} className="grid gap-x-6 gap-y-2 sm:grid-cols-[7rem_minmax(0,1fr)_10rem]">
                  <h2 className="font-semibold">{b.label}</h2>
                  <div className="grid gap-[6px]">
                    {([["Cobros", b.receivable, "var(--s1)"], ["Pagos", b.payable, "var(--s2)"]] as const).map(([k, v, c]) => (
                      <div key={k} className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-2 text-sm" title={`${k}: USD ${fmt(v)}`}>
                        <span style={{ color: "var(--mut)" }}>{k}</span>
                        <span className="flex items-center gap-2">
                          <i className="h-4 rounded-r-[4px]" style={{ background: c, width: `${(v / max) * 78}%`, minWidth: v ? 3 : 0 }} />
                          <span className="num">{compact(v)}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="text-sm sm:text-right">
                    <span style={{ color: "var(--mut)" }}>{b.net >= 0 ? "Neto por cobrar" : "Neto por pagar"}</span>
                    <br /><span className="num text-base">USD {fmt(Math.abs(b.net))}</span>
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-6 text-sm" style={{ color: "var(--mut)" }}>
              Compensar en la misma ventana no elimina todo: si el cobro se atrasa, el pago queda expuesto.
            </p>
          </section>

          <section className="panel">
            <div className="p-5 pb-2 sm:px-7"><h2 className="text-lg font-semibold">Operaciones</h2><p className="text-sm" style={{ color: "var(--mut)" }}>Datos inventados para la demo.</p></div>
            <div className="scroll-x px-1 pb-2 sm:px-3">
              <table className="tbl min-w-[34rem]">
                <thead><tr><th>Operación</th><th>Tipo</th><th className="r">USD</th><th className="r">Días</th><th><span className="sr-only">Quitar</span></th></tr></thead>
                <tbody>
                  {ops.map((o) => (
                    <tr key={o.id}><th scope="row">{o.name}</th><td>{o.side === "exportador" ? "Cobro" : "Pago"}</td><td className="num r">{fmt(o.amount)}</td><td className="num r">{o.days}</td>
                      <td className="r"><button className="link text-sm" onClick={() => setOps((l) => l.filter((q) => q.id !== o.id))} aria-label={`Quitar ${o.name}`}>Quitar</button></td></tr>
                  ))}
                  {!ops.length && <tr><td colSpan={5} style={{ color: "var(--mut)" }}>Sin operaciones. Agrega una o <button className="link" onClick={() => setOps(DEMO)}>vuelve al ejemplo</button>.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div className="grid gap-6">
          <form className="panel grid gap-4 p-5" onSubmit={(e) => { e.preventDefault(); setOps((l) => [...l, { id: crypto.randomUUID(), name: name.trim() || (side === "exportador" ? "Cobro nuevo" : "Pago nuevo"), side, currency: "USD", amount, days, ref: DEMO_MARKET.spot }]); setName(""); }}>
            <h2 className="text-lg font-semibold">Agregar operación</h2>
            <div><label htmlFor="nombre" className="field-label">Nombre</label><div className="field"><input id="nombre" className="text" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></div></div>
            <Segmented label="Tipo" value={side} onChange={setSide} options={[{ value: "exportador", label: "Cobro" }, { value: "importador", label: "Pago" }]} />
            <NumberField label="Monto" prefix="USD" value={amount} min={1000} max={1e9} onChange={setAmount} />
            <NumberField label="Días para liquidar" value={days} min={1} max={365} onChange={(v) => setDays(Math.round(v))} />
            <button className="btn">Agregar</button>
          </form>
          <section className="panel grid gap-4 p-5">
            <h2 className="text-lg font-semibold">¿Hasta dónde subir el precio?</h2>
            <p className="text-sm" style={{ color: "var(--mut)" }}>
              Juego de Stackelberg: quien estructura anuncia un recargo y el cliente responde cubriendo menos si le parece caro. Costo supuesto de 1%.
            </p>
            <Slider label="Aversión del cliente" value={lambda} min={0.05} max={0.5} step={0.05} format={(v) => fmt(v, 2)} onChange={setLambda} />
            <dl className="grid grid-cols-2 gap-4">
              <div><dt className="text-sm" style={{ color: "var(--mut)" }}>Recargo de equilibrio</dt><dd className="num text-lg">{pct(game.markup, 1)}</dd></div>
              <div><dt className="text-sm" style={{ color: "var(--mut)" }}>El cliente cubre</dt><dd className="num text-lg">{pct(game.coverage)}</dd></div>
            </dl>
            <p className="text-sm" style={{ color: "var(--mut)" }}>Por cada USD 1,000,000, utilidad teórica de {mxn(game.profit * 1e6 * market.spot)}. Es un ejercicio, no una tarifa.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
