import type { OperationInput } from "@/shared/quant/validate";

export type Status = "Simulada" | "Contacto preparado" | "Analizada" | "Aprobada en demo";

export interface Doc {
  name: string;
  sha256: string;
}

export interface OpRecord {
  id: string;
  name: string;
  op: OperationInput;
  /** Fecha de cobro o pago, AAAA-MM-DD. */
  due: string;
  status: Status;
  /** Costo simulado en MXN al momento de guardar. */
  cost: number;
  docs: Doc[];
  demo?: boolean;
}

const DAY = 86_400_000;
const utc = (iso: string) => Date.parse(iso + "T00:00:00Z");

/** Fecha local en AAAA-MM-DD. */
export const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const addDays = (iso: string, n: number) => new Date(utc(iso) + n * DAY).toISOString().slice(0, 10);
export const daysLeft = (due: string, today: string) => Math.round((utc(due) - utc(today)) / DAY);

export function demoRecords(today: string): OpRecord[] {
  const mk = (id: string, name: string, side: OperationInput["side"], amount: number, left: number, coverage: number, status: Status, cost: number, docs: Doc[]): OpRecord => ({
    id, name, due: addDays(today, left), status, cost, docs, demo: true,
    op: { side, currency: "USD", amount, days: Math.max(30, left), ref: 19.6, coverage, deductible: 0 },
  });
  return [
    mk("demo-1", "Autopartes a Texas", "exportador", 1_000_000, 52, 0.8, "Contacto preparado", 468_000, [{ name: "factura-demo.pdf", sha256: "ejemplo" }]),
    mk("demo-2", "Maquinaria de Shenzhen", "importador", 500_000, 12, 0.5, "Simulada", 110_000, []),
    mk("demo-3", "Muebles a Chicago", "exportador", 240_000, 85, 1, "Simulada", 158_000, [{ name: "pedido-demo.pdf", sha256: "ejemplo" }]),
  ];
}

export interface Alert {
  id: string;
  tone: "warn" | "bad";
  text: string;
}

export function alertsFor(records: OpRecord[], today: string): Alert[] {
  const out: Alert[] = [];
  for (const r of records) {
    const left = daysLeft(r.due, today);
    const verb = r.op.side === "exportador" ? "Cobro" : "Pago";
    if (left < 0) out.push({ id: r.id + "v", tone: "bad", text: `${r.name}: ${verb.toLowerCase()} vencido hace ${-left} ${left === -1 ? "día" : "días"}.` });
    else if (left <= 15) out.push({ id: r.id + "p", tone: "bad", text: `${r.name}: ${verb.toLowerCase()} ${left === 0 ? "hoy" : `en ${left} ${left === 1 ? "día" : "días"}`} y sin protección contratada.` });
    if (!r.docs.length) out.push({ id: r.id + "d", tone: "warn", text: `${r.name}: falta la factura o evidencia.` });
  }
  return out;
}

export function totals(records: OpRecord[]) {
  const mxn = (side: OperationInput["side"]) => records.filter((r) => r.op.side === side).reduce((a, r) => a + r.op.amount * r.op.ref, 0);
  const receivable = mxn("exportador");
  const payable = mxn("importador");
  return { receivable, payable, gross: receivable + payable };
}
