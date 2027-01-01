import type { Side } from "./fx";

export const CURRENCIES = ["USD", "EUR", "CAD", "GBP", "JPY", "CNY"] as const;

export interface OperationInput {
  side: Side;
  currency: string;
  amount: number;
  days: number;
  ref: number;
  coverage: number;
  /** Movimiento que absorbe el cliente antes de que pague la protección. */
  deductible?: number;
}

type Parsed = { ok: true; value: OperationInput } | { ok: false; errors: Record<string, string> };

/** Única validación de entrada: la usan la API de A, la API de B y los formularios. */
export function parseOperation(raw: unknown): Parsed {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const num = (k: string, lo: number, hi: number, msg: string) => {
    const v = r[k];
    if (typeof v !== "number" || !Number.isFinite(v) || v < lo || v > hi) errors[k] = msg;
    return v as number;
  };
  if (r.side !== "exportador" && r.side !== "importador") errors.side = "Elige exportador o importador.";
  if (!CURRENCIES.includes(r.currency as (typeof CURRENCIES)[number])) errors.currency = "Divisa no admitida.";
  const value = {
    side: r.side as Side,
    currency: r.currency as string,
    amount: num("amount", 1_000, 1_000_000_000, "Escribe un monto entre 1,000 y 1,000,000,000."),
    days: num("days", 1, 365, "Escribe un plazo entre 1 y 365 días."),
    ref: num("ref", 0.01, 1_000, "Escribe un tipo de cambio mayor que 0.01."),
    coverage: num("coverage", 0, 1, "La cobertura va de 0% a 100%."),
    deductible: r.deductible === undefined ? 0 : num("deductible", 0, 0.05, "El deducible va de 0% a 5%."),
  };
  if (!errors.days && !Number.isInteger(value.days)) errors.days = "El plazo va en días enteros.";
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value };
}
