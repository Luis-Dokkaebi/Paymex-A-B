import { adverseMove } from "@/shared/quant/fx";
import type { InstrumentId, ShieldInput } from "./shield";

/** Estados de una solicitud. Sin proveedor conectado solo se llega a «Cotización recibida», capturada a mano. */
export const STATUSES = ["Borrador", "Enviada", "Cotización recibida", "Aceptada por cliente", "Confirmada por proveedor", "Vencida", "Cancelada"] as const;
export type Status = (typeof STATUSES)[number];
/** Estados que exigen la respuesta de un proveedor conectado. La interfaz nunca los asigna. */
export const NEEDS_PROVIDER: readonly Status[] = ["Enviada", "Aceptada por cliente", "Confirmada por proveedor"];

export interface Quote {
  provider: string;
  cost: number;
  firm: boolean;
  expires: string;
}

export interface ExposureRecord {
  id: string;
  name: string;
  input: ShieldInput;
  due: string;
  docs: { name: string; sha256: string }[];
  instrument: InstrumentId;
  /** Costo estimado por el modelo al guardar; null si no hay estimación. */
  estimate: number | null;
  status: "Borrador" | "Cotización recibida" | "Cancelada";
  quotes: Quote[];
  settled?: { rate: number; open: number; covered: number | null };
}

const DAY = 86_400_000;
const utc = (d: string) => Date.parse(d + "T00:00:00Z");
export const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const addDays = (d: string, n: number) => new Date(utc(d) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / DAY);

export const statusOf = (r: ExposureRecord, today: string): Status => (r.status !== "Cancelada" && r.due < today ? "Vencida" : r.status);

export function summary(records: ExposureRecord[], today: string, shock = 0.1) {
  const live = records.filter((r) => !r.settled && ["Borrador", "Cotización recibida"].includes(statusOf(r, today)));
  const value = (r: ExposureRecord) => r.input.amount * r.input.ref;
  const total = live.reduce((a, r) => a + value(r), 0);
  return {
    count: live.length,
    total,
    days: total ? live.reduce((a, r) => a + value(r) * daysBetween(today, r.due), 0) / total : null,
    loss: live.reduce((a, r) => a + adverseMove(r.input.side, r.input.amount, r.input.ref, r.input.ref * (r.input.side === "exportador" ? 1 - shock : 1 + shock)), 0),
    requested: live.reduce((a, r) => a + value(r) * r.input.coverage, 0),
    /** Ningún proveedor conectado puede confirmar, así que nada está cubierto. */
    confirmed: 0,
  };
}

export interface Alert {
  id: string;
  tone: "warn" | "bad";
  text: string;
  action: string;
}

const days = (n: number) => `${n} ${n === 1 ? "día" : "días"}`;

export function alerts(records: ExposureRecord[], today: string): Alert[] {
  const out: Alert[] = [];
  for (const r of records) {
    const st = statusOf(r, today);
    if (st === "Cancelada" || r.settled) continue;
    const left = daysBetween(today, r.due);
    if (st === "Vencida") {
      out.push({ id: r.id + "v", tone: "bad", text: `${r.name}: venció hace ${days(-left)} y falta conciliar.`, action: "Captura el tipo de cambio final." });
      continue;
    }
    if (left <= 15) out.push({ id: r.id + "p", tone: "bad", text: `${r.name}: ${left === 0 ? "vence hoy" : `faltan ${days(left)}`} y sigue sin cobertura confirmada.`, action: "Pide cotización ya o decide conservar el riesgo." });
    for (const q of r.quotes) if (q.expires < today) out.push({ id: r.id + q.provider, tone: "warn", text: `${r.name}: la cotización de ${q.provider} ya venció.`, action: "Solicita una nueva." });
    if (r.estimate !== null && r.estimate > 0) for (const q of r.quotes) if (q.expires >= today && q.cost > r.estimate * 1.5) out.push({ id: r.id + q.provider + "c", tone: "warn", text: `${r.name}: ${q.provider} cobra más de 1.5 veces lo que estima el modelo.`, action: "Pide el desglose y compara con otro proveedor." });
    if (!r.docs.length) out.push({ id: r.id + "d", tone: "warn", text: `${r.name}: falta la factura o evidencia.`, action: "Adjúntala al registrar la exposición." });
  }
  return out;
}
