/** Economía unitaria. Toda función devuelve null cuando falta un dato: nunca cero ni un relleno. */
export type Maybe = number | null;

export const cac = (cost: Maybe, newPayingClients: Maybe): Maybe =>
  cost === null || newPayingClients === null || newPayingClients <= 0 ? null : cost / newPayingClients;

export const grossProfit = (monthlyRevenue: Maybe, margin: Maybe): Maybe =>
  monthlyRevenue === null || margin === null ? null : monthlyRevenue * margin;

export const payback = (c: Maybe, monthlyGross: Maybe): Maybe => (c === null || monthlyGross === null || monthlyGross <= 0 ? null : c / monthlyGross);

/** Vida media en meses con cancelación constante: 1 / (1 - retención). */
export const lifetime = (monthlyRetention: Maybe): Maybe => (monthlyRetention === null || monthlyRetention >= 1 || monthlyRetention < 0 ? null : 1 / (1 - monthlyRetention));

export const ltv = (monthlyGross: Maybe, life: Maybe): Maybe => (monthlyGross === null || life === null ? null : monthlyGross * life);

export const ratio = (a: Maybe, b: Maybe): Maybe => (a === null || b === null || b === 0 ? null : a / b);

/** Retención compuesta. Los clientes son enteros, así que también da el rango entero. */
export function compound(start: number, monthly: number, months: number) {
  const rate = monthly ** months;
  const equivalent = start * rate;
  return { rate, equivalent, low: Math.floor(equivalent), high: Math.ceil(equivalent) };
}

/**
 * Altas mensuales necesarias para pasar de `start` a `target` en `months`, si cada mes se conserva
 * `monthly` de la base. Las altas de un mes empiezan a perder clientes al mes siguiente.
 */
export function requiredAdds(start: number, target: number, monthly: number, months: number) {
  let weight = 0;
  for (let k = 0; k < months; k++) weight += monthly ** k;
  const kept = start * monthly ** months;
  const perMonth = Math.max(0, (target - kept) / weight);
  return { kept, perMonth, total: Math.max(0, Math.ceil(perMonth * months - 1e-9)) };
}

export const arr = (verifiedMrr: Maybe): Maybe => (verifiedMrr === null ? null : verifiedMrr * 12);

export interface Breakdown {
  subscriptions: Maybe;
  services: Maybe;
  implementation: Maybe;
  projects: Maybe;
}

/** Compara el desglose capturado con el total reportado. */
export function reconcile(b: Breakdown, reported: number) {
  const v = Object.values(b) as Maybe[];
  const sum = v.reduce<number>((a, x) => a + (x ?? 0), 0);
  const captured = v.filter((x) => x !== null).length;
  const gap = reported - sum;
  return {
    sum,
    gap,
    state: captured === 0 ? "vacio" : Math.abs(gap) < 0.5 ? (captured === v.length ? "cuadra" : "parcial") : gap < 0 ? "excede" : "parcial",
    recurringShare: captured === v.length && Math.abs(gap) < 0.5 ? ((b.subscriptions ?? 0) + (b.services ?? 0)) / reported : null,
  } as const;
}
