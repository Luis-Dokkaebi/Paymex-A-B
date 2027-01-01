"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { analyze, COVER_LIMIT } from "@/shared/quant/analysis";
import { indemnity } from "@/shared/quant/pricing";
import { adverseMove, type Side } from "@/shared/quant/fx";
import { fmt, mxn, pct, rate } from "@/shared/quant/format";
import { NumberField, Segmented, Slider } from "@/shared/ui/Controls";

const REF = 19.6;

/** Portada interactiva: el cliente mueve el dólar y ve qué parte del golpe absorbe la protección. */
export function Gap() {
  const [side, setSide] = useState<Side>("exportador");
  const [amount, setAmount] = useState(1_000_000);
  const [final, setFinal] = useState(17);
  const [coverage, setCoverage] = useState(0.8);
  const exp = side === "exportador";

  const q = useDeferredValue(useMemo(() => ({ side, amount, coverage }), [side, amount, coverage]));
  const cost = useMemo(() => analyze({ ...q, currency: "USD", days: 60, ref: REF, deductible: 0 }).indicative.total, [q]);

  const start = amount * REF;
  const end = amount * final;
  const loss = adverseMove(side, amount, REF, final);
  const paid = indemnity({ side, amount, coverage, protected: REF, deductible: 0, limit: COVER_LIMIT }, final);
  const residual = Math.max(0, loss) - paid;
  const capped = loss > 0 && paid < loss * coverage - 1;
  const max = amount * 24;
  const w = (v: number) => `${(v / max) * 100}%`;
  const choose = (s: Side) => {
    setSide(s);
    setFinal(s === "exportador" ? 17 : 22);
    setAmount(s === "exportador" ? 1_000_000 : 500_000);
  };

  return (
    <section className="wrap pt-10 lg:pt-16" aria-labelledby="titulo">
      <h1 id="titulo" className="wide max-w-[19ch] text-[clamp(2.1rem,5.6vw,4.25rem)] font-semibold leading-[1.02]">
        Protege el valor de tus operaciones internacionales.
      </h1>
      <div className="mt-6 grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
        <p className="max-w-[46ch] text-xl leading-relaxed" style={{ color: "var(--mut)" }}>
          {exp ? "Vendiste hoy. Cobras en 60 días." : "Compraste hoy. Pagas en 60 días."}{" "}
          <span style={{ color: "var(--ink)" }}>¿Qué pasa si cambia el dólar?</span> Calcula cuánto puedes proteger y cuánto cuesta.
        </p>
        <div className="w-full sm:w-[22rem]">
          <Segmented hideLabel label="Tipo de empresa" value={side} onChange={choose} options={[{ value: "exportador", label: "Soy exportador" }, { value: "importador", label: "Soy importador" }]} />
        </div>
      </div>

      <div className="mt-8 rounded-xl p-5 sm:p-8" style={{ background: "var(--sunken)" }}>
        <div className="grid gap-x-10 gap-y-5 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_12rem]">
          <Slider
            label={`El día del ${exp ? "cobro" : "pago"}, el dólar vale`}
            value={final} min={15} max={24} step={0.1} onChange={setFinal}
            format={(v) => `${rate(v)} MXN`}
          />
          <Slider label="Parte protegida" value={coverage} min={0} max={1} step={0.05} onChange={setCoverage} format={(v) => pct(v)} />
          <NumberField label={exp ? "Monto de la venta" : "Monto de la compra"} prefix="USD" value={amount} min={1_000} max={100_000_000} onChange={setAmount} />
        </div>

        <dl className="mt-8 grid gap-6">
          <Row label={`Al pactar, a ${rate(REF)}`} value={mxn(start)}>
            <i className="h-full rounded-r-[4px]" style={{ width: w(start), background: "var(--bare)" }} />
          </Row>
          <Row label={`Al ${exp ? "cobrar" : "pagar"}, sin protección`} value={mxn(end)}>
            <i className="h-full rounded-r-[4px]" style={{ width: w(exp ? end : Math.min(start, end)), background: "var(--ink)" }} />
            {loss > 0 && <i className={exp ? "gap-lost h-full" : "h-full rounded-r-[4px]"} style={{ width: w(loss), ...(exp ? {} : { background: "var(--bad)", marginLeft: 2 }) }} />}
          </Row>
          <Row label={`Al ${exp ? "cobrar" : "pagar"}, con protección`} value={mxn(exp ? end + paid : end - paid)}>
            {exp ? (
              <>
                <i className="h-full" style={{ width: w(end), background: "var(--ink)", borderRadius: paid > 0 ? 0 : "0 4px 4px 0" }} />
                {paid > 0 && <i className="h-full rounded-r-[4px]" style={{ width: w(paid), background: "var(--good)", marginLeft: 2 }} />}
                {residual > 0 && <i className="gap-lost h-full" style={{ width: w(residual) }} />}
              </>
            ) : (
              <>
                <i className="h-full" style={{ width: w(Math.min(start, end)), background: "var(--ink)", borderRadius: residual > 0 ? 0 : "0 4px 4px 0" }} />
                {residual > 0 && <i className="h-full rounded-r-[4px]" style={{ width: w(residual), background: "var(--bad)", marginLeft: 2 }} />}
                {paid > 0 && <i className="gap-paid h-full" style={{ width: w(paid), marginLeft: 2 }} />}
              </>
            )}
          </Row>
        </dl>

        <div className="mt-8 grid items-end gap-6 border-t pt-6 lg:grid-cols-[minmax(0,1fr)_auto]" style={{ borderColor: "var(--strong)" }} aria-live="polite">
          <p className="max-w-[62ch] text-lg leading-relaxed">
            {loss > 0 ? (
              <>
                {exp ? "Recibes los mismos dólares, pero valen" : "Debes los mismos dólares, pero cuestan"} <b className="num font-medium">{mxn(loss)}</b> {exp ? "menos" : "más"}.{" "}
                {coverage > 0 ? (
                  <>La protección pagaría <b className="num font-medium">{mxn(paid)}</b> y tú absorberías <b className="num font-medium">{mxn(residual)}</b>{capped ? `, porque se alcanzó el límite de ${pct(COVER_LIMIT)}` : ""}.</>
                ) : "Sin protección, lo absorbes completo."}
              </>
            ) : loss < 0 ? (
              <>El movimiento te favorece en <b className="num font-medium">{mxn(-loss)}</b>. La protección no paga nada{coverage > 0 ? " y su costo no se devuelve" : ""}.</>
            ) : <>El dólar terminó igual. La protección no paga nada{coverage > 0 ? " y su costo no se devuelve" : ""}.</>}{" "}
            {coverage > 0 && <>Costo simulado de protegerte: <b className="num font-medium">{mxn(cost)}</b> ({pct(cost / (amount * REF * coverage), 1)} de lo protegido), sin descontar arriba.</>}
          </p>
          <Link className="btn" href={`/simular?tipo=${side}&monto=${Math.round(amount)}&cobertura=${Math.round(coverage * 100)}`}>Calcular mi operación</Link>
        </div>
      </div>
      <p className="mt-3 text-sm" style={{ color: "var(--mut)" }}>
        Simulación. El tipo de cambio de {rate(REF)} es un ejemplo, no un dato de mercado. {fmt(3000)} escenarios con volatilidad supuesta de 12% anual. No es una cotización.
      </p>
    </section>
  );
}

function Row({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-4 gap-y-1.5">
      <dt className="text-[0.9375rem]">{label}</dt>
      <dd className="num text-[clamp(1.05rem,2.2vw,1.5rem)] leading-none">{value}</dd>
      <dd className="col-span-2 flex h-6" aria-hidden="true">{children}</dd>
    </div>
  );
}
