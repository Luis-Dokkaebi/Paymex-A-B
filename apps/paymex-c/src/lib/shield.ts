import { parseOperation, type OperationInput } from "@/shared/quant/validate";

/** Tipos y validación que comparten la interfaz y la API. El cálculo vive en lib/server. */
export interface ShieldInput extends OperationInput {
  /** Margen comercial de la operación, fracción del valor. */
  margin: number;
  /** Costo máximo que acepta el cliente, fracción del valor protegido. */
  budget: number;
  /** Quiere conservar el beneficio si el tipo de cambio mejora. */
  upside: boolean;
  /** Puede aportar margen o garantía. */
  collateral: boolean;
  /** Tipo de cambio observado al vencimiento, para conciliar. */
  final?: number;
}

export const INSTRUMENTS = ["nada", "forward", "opcion", "collar", "swap", "factoraje", "futuro"] as const;
export type InstrumentId = (typeof INSTRUMENTS)[number];

export interface Alternative {
  id: InstrumentId;
  /** null = no hay estimación responsable sin cotización. */
  numbers: null | {
    cost: number;
    var95: number;
    cvar95: number;
    /** Resultado adverso neto en cada escenario ilustrativo. Negativo = a favor. */
    scenarios: number[];
    /** Resultado adverso neto en el tipo de cambio final, si se pidió. */
    atFinal?: number;
  };
  /** Motivo por el que no cumple los límites del cliente. */
  excluded?: string;
}

/** [cliente][proveedor] → [pago del cliente, pago del proveedor], en miles de MXN. */
export type Matrix = [number, number][][];

export interface ShieldResult {
  notional: number;
  scenarios: number[];
  risk: {
    var95: number;
    cvar95: number;
    probAdverse: number;
    range: [number, number];
    basis: number;
    histogram: { from: number; to: number; share: number }[];
    paths: number;
  };
  regime: { probabilities: number[]; transition: number[][]; days: number };
  volatility: { model: string; annual: number; error: number }[];
  alternatives: Alternative[];
  suggested: InstrumentId;
  game: { one: Matrix; many: Matrix };
}

export function parseShield(raw: unknown): { ok: true; value: ShieldInput } | { ok: false; errors: Record<string, string> } {
  const base = parseOperation(raw);
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const errors: Record<string, string> = base.ok ? {} : { ...base.errors };
  const num = (k: string, lo: number, hi: number, msg: string) => {
    const v = r[k];
    if (typeof v !== "number" || !Number.isFinite(v) || v < lo || v > hi) errors[k] = msg;
    return v as number;
  };
  const margin = num("margin", 0.001, 0.95, "El margen va de 0.1% a 95%.");
  const budget = num("budget", 0, 0.2, "El presupuesto va de 0% a 20%.");
  for (const k of ["upside", "collateral"]) if (typeof r[k] !== "boolean") errors[k] = "Responde sí o no.";
  const final = r.final === undefined ? undefined : num("final", 0.01, 1_000, "Escribe un tipo de cambio mayor que 0.01.");
  if (!base.ok || Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { ...base.value, margin, budget, upside: r.upside as boolean, collateral: r.collateral as boolean, final } };
}

/** Escenarios ilustrativos: con referencia 19.00 son 19, 18, 17 y 16 (o 19 a 22 si se paga en divisa). */
export const illustrative = (side: ShieldInput["side"], ref: number) =>
  [0, 1, 2, 3].map((k) => Math.round(ref * (1 + ((side === "exportador" ? -1 : 1) * k) / 19) * 100) / 100);
