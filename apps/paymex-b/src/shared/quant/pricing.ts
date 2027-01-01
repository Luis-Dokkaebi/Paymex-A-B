/** Precio indicativo de la protección, por componentes. Cargas = supuestos editables. */
export interface Loads {
  /** Costo de cobertura externa, fracción del nocional. */
  hedge: number;
  expenses: number;
  /** Costo anual del capital retenido. */
  capitalRate: number;
  /** Cuota cedida en reaseguro y su recargo sobre la pérdida cedida. */
  ceded: number;
  reinsuranceLoad: number;
  /** Recargos sobre la pérdida esperada y margen comercial sobre el subtotal. */
  riskMargin: number;
  commercial: number;
}

export const DEMO_LOADS: Loads = {
  hedge: 0.0015,
  expenses: 0.001,
  capitalRate: 0.14,
  ceded: 0.3,
  reinsuranceLoad: 0.2,
  riskMargin: 0.15,
  commercial: 0.08,
};

export interface Cover {
  side: "exportador" | "importador";
  amount: number;
  coverage: number;
  /** Tipo de cambio que se protege. */
  protected: number;
  /** Movimiento que absorbe el cliente antes de que pague la cobertura (fracción). */
  deductible: number;
  /** Indemnización máxima, fracción del valor de referencia cubierto. */
  limit: number;
}

/** Indemnización de un contrato por índice para un tipo de cambio final. */
export function indemnity(c: Cover, final: number): number {
  const s = c.side === "exportador" ? 1 : -1;
  const perUnit = Math.max(0, s * (c.protected - final) - c.deductible * c.protected);
  return Math.min(perUnit, c.limit * c.protected) * c.amount * c.coverage;
}

export interface PriceLine {
  label: string;
  value: number;
  why: string;
}

export function price(c: Cover, finals: number[], days: number, l: Loads) {
  const claims = finals.map((f) => indemnity(c, f)).sort((a, b) => a - b);
  const expected = claims.reduce((a, b) => a + b, 0) / claims.length;
  const k = Math.max(1, Math.round(claims.length * 0.01));
  const es99 = claims.slice(-k).reduce((a, b) => a + b, 0) / k;
  const notional = c.amount * c.coverage * c.protected;
  const capital = Math.max(0, es99 - expected) * (1 - l.ceded);
  const lines: PriceLine[] = [
    { label: "Pérdida esperada", value: expected, why: "Promedio de indemnizaciones en la simulación" },
    { label: "Cobertura externa", value: notional * l.hedge, why: "Costo supuesto de transferir parte del riesgo al mercado" },
    { label: "Gastos", value: notional * l.expenses, why: "Operación y distribución" },
    { label: "Costo de capital", value: (capital * l.capitalRate * days) / 365, why: "Capital que respalda el 1% peor de los escenarios" },
    { label: "Reaseguro", value: expected * l.ceded * l.reinsuranceLoad, why: "Recargo sobre la parte cedida" },
    { label: "Margen de riesgo", value: expected * l.riskMargin, why: "Margen por error de modelo" },
  ];
  const sub = lines.reduce((a, b) => a + b.value, 0);
  lines.push({ label: "Margen comercial", value: sub * l.commercial, why: "Distribución y servicio" });
  const total = sub * (1 + l.commercial);
  return {
    lines,
    total,
    rate: notional ? total / notional : 0,
    expected,
    es99,
    capital,
    probClaim: claims.filter((v) => v > 0).length / claims.length,
    lossRatio: total ? expected / total : 0,
  };
}
