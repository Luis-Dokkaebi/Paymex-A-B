/**
 * Stackelberg: el estructurador anuncia un recargo m y el cliente responde con la cobertura h que
 * minimiza (1-h)·E + λ·(1-h)²·R + h·(E + m), donde E es pérdida esperada y R riesgo de cola.
 * Derivando: h*(m) = 1 - m / (2·λ·R). El líder maximiza (m - c)·h*(m), con c su costo.
 */
export interface Game {
  tailRisk: number;
  lambda: number;
  cost: number;
}

export const clientResponse = (g: Game, m: number) => Math.min(1, Math.max(0, 1 - m / (2 * g.lambda * g.tailRisk)));

export function equilibrium(g: Game) {
  const cap = 2 * g.lambda * g.tailRisk;
  const markup = g.cost >= cap ? cap : (cap + g.cost) / 2;
  const coverage = clientResponse(g, markup);
  return { markup, coverage, profit: (markup - g.cost) * coverage, cap };
}
