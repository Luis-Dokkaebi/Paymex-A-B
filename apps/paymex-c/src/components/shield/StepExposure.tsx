"use client";

import { useId, useRef, useState } from "react";
import { parseCfdi } from "@/lib/cfdi";
import { addDays, daysBetween } from "@/lib/exposures";
import type { Side } from "@/shared/quant/fx";
import { mxn, pct } from "@/shared/quant/format";
import { CURRENCIES } from "@/shared/quant/validate";
import { NumberField, Segmented } from "@/shared/ui/Controls";
import { Origin } from "../Source";

export interface Draft {
  name: string;
  side: Side;
  currency: string;
  amount: number;
  ref: number;
  margin: number;
  due: string;
  docs: { name: string; sha256: string }[];
  confirmed: boolean;
}

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

interface Props {
  today: string;
  draft: Draft;
  onChange: (d: Draft) => void;
  busy: boolean;
  ready: boolean;
  onNext: () => void;
}

export function StepExposure({ today, draft, onChange, busy, ready, onNext }: Props) {
  const ids = useId();
  const file = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState<{ tone: "good" | "warn"; text: string }>();
  const [tried, setTried] = useState(false);
  const days = daysBetween(today, draft.due);
  const dueBad = !(days >= 1 && days <= 365);
  // Cualquier cambio obliga a confirmar otra vez antes de calcular.
  const set = (p: Partial<Draft>) => onChange({ ...draft, confirmed: false, ...p });
  const exp = draft.side === "exportador";

  const load = async (f?: File) => {
    if (!f) return;
    if (f.size > 10_000_000) return setNote({ tone: "warn", text: "El archivo pesa más de 10 MB." });
    const buf = await f.arrayBuffer();
    const doc = { name: f.name.slice(0, 120), sha256: hex(await crypto.subtle.digest("SHA-256", buf)) };
    const docs = [...draft.docs.filter((d) => d.sha256 !== doc.sha256), doc];
    if (!/\.xml$/i.test(f.name)) {
      set({ docs });
      return setNote({ tone: "warn", text: "Archivo adjunto. Solo leemos datos de facturas XML (CFDI); captura el monto y las fechas a mano." });
    }
    const p = parseCfdi(new TextDecoder().decode(buf));
    if (!p.ok) {
      set({ docs });
      return setNote({ tone: "warn", text: p.error });
    }
    set({ docs, amount: p.value.amount, currency: p.value.currency, ...(p.value.ref && { ref: p.value.ref }) });
    setNote({ tone: "good", text: `Leímos ${p.value.currency} ${p.value.amount.toLocaleString("es-MX")}, factura del ${p.value.date}${p.value.ref ? ` a ${p.value.ref}` : ", sin tipo de cambio"}. Falta la fecha de cobro o pago: la factura no la trae.` });
  };

  return (
    <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
      <div>
        <h2 className="h2">¿Qué está en riesgo?</h2>
        <p className="mt-4 text-lg" style={{ color: "var(--mut)" }}>Carga la factura electrónica o escribe los datos. Tú los confirmas antes de calcular.</p>
        <input ref={file} type="file" accept=".xml,.pdf,image/*" className="sr-only" tabIndex={-1} aria-label="Archivo de la factura" onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ""; }} />
        <button type="button" className="btn btn-2 mt-6" onClick={() => file.current?.click()}>Cargar factura</button>
        {note && <p className="mt-4" role="status"><span className="tag" data-tone={note.tone} style={{ whiteSpace: "normal" }}>{note.text}</span></p>}
        {draft.docs.map((d) => <p key={d.sha256} className="mt-3 text-sm break-all" style={{ color: "var(--mut)" }}><b className="font-semibold" style={{ color: "var(--ink)" }}>{d.name}</b><br />SHA-256 <span className="num">{d.sha256.slice(0, 16)}…</span></p>)}
        <p className="mt-6 text-sm" style={{ color: "var(--mut)" }}>El archivo no sale de tu navegador: solo se guarda su nombre y su huella. Los números se envían al motor para calcular y no se almacenan ahí.</p>
      </div>
      <form className="grid content-start gap-6" noValidate onSubmit={(e) => { e.preventDefault(); if (ready && draft.confirmed) onNext(); else setTried(true); }}>
        <div className="flex flex-wrap items-center justify-between gap-3"><Origin kind="capturado" /></div>
        <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor={ids + "n"}>Nombre para reconocerla</label>
            <div className="field"><input id={ids + "n"} className="text" maxLength={60} placeholder="Autopartes a Texas" value={draft.name} onChange={(e) => onChange({ ...draft, name: e.target.value })} /></div>
          </div>
          <Segmented label="En esta operación" value={draft.side} onChange={(side) => set({ side })} options={[{ value: "exportador", label: "Cobro divisa" }, { value: "importador", label: "Pago divisa" }]} />
          <NumberField label="Monto" value={draft.amount} min={1_000} max={1_000_000_000} decimals={2} onChange={(amount) => set({ amount })} />
          <div>
            <label className="field-label" htmlFor={ids + "c"}>Divisa</label>
            <div className="field"><select id={ids + "c"} className="text" value={draft.currency} onChange={(e) => set({ currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          </div>
          <NumberField label="Tipo de cambio de referencia" suffix={`MXN/${draft.currency}`} value={draft.ref} min={0.01} max={1000} decimals={4} onChange={(ref) => set({ ref })} hint="Lo capturas tú: no hay un mercado en vivo conectado. 19.00 es un ejemplo." />
          <NumberField label="Margen de la operación" suffix="%" value={Math.round(draft.margin * 1000) / 10} min={0.1} max={95} decimals={1} onChange={(v) => set({ margin: v / 100 })} hint={`Equivale a ${mxn(draft.amount * draft.ref * draft.margin)}.`} />
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor={ids + "d"}>Fecha en que {exp ? "cobras" : "pagas"}</label>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <div className="field !mt-0 w-full sm:w-52" data-bad={dueBad ? "" : undefined}><input id={ids + "d"} type="date" min={addDays(today, 1)} max={addDays(today, 365)} value={draft.due} aria-invalid={dueBad} onChange={(e) => e.target.value && set({ due: e.target.value })} /></div>
              {[30, 60, 90].map((d) => <button key={d} type="button" className="btn btn-2" aria-pressed={days === d} style={days === d ? { background: "var(--ink)", color: "#fff" } : undefined} onClick={() => set({ due: addDays(today, d) })}>{d} días</button>)}
            </div>
            {dueBad ? <p className="field-error">Elige una fecha entre mañana y un año.</p> : <p className="field-hint">Faltan {days} {days === 1 ? "día" : "días"}.</p>}
          </div>
        </div>
        <div className="border-t pt-5" style={{ borderColor: "var(--line)" }}>
          <label className="flex items-start gap-3 text-lg">
            <input type="checkbox" className="mt-1.5 size-5 flex-none accent-[#0c1512]" disabled={dueBad} checked={draft.confirmed} onChange={(e) => onChange({ ...draft, confirmed: e.target.checked })} />
            <span>Confirmo: {exp ? "cobro" : "pago"} <b className="num font-medium">{draft.currency} {draft.amount.toLocaleString("es-MX")}</b> en <b className="num font-medium">{days}</b> días, con referencia de <b className="num font-medium">{draft.ref}</b> y margen de <b className="num font-medium">{pct(draft.margin, 1)}</b>.</span>
          </label>
          {tried && !draft.confirmed && <p className="field-error" role="alert">Confirma los datos para calcular.</p>}
          <button type="submit" className="btn mt-5 w-full sm:w-auto" disabled={draft.confirmed && !ready}>{busy && draft.confirmed ? "Calculando…" : "Medir el riesgo"}</button>
        </div>
      </form>
    </div>
  );
}
