import { lossAt, NAMED_MIXES, type HedgeCosts, type Mix } from "./hedge";
import { YEAR, type Market, type Side } from "./fx";
import { ewmaVariance, returnsOf } from "./volatility";
import { quantile, tail } from "./scenarios";

export interface BacktestRow {
  id: string;
  name: string;
  trades: number;
  meanLoss: number;
  cvar: number;
  worst: number;
  /** Pérdida por operación, en fracción del valor de referencia. */
  losses: number[];
}

/**
 * Recorre la serie abriendo una operación cada `every` días. La volatilidad usada para
 * valorar la opción sale solo de rendimientos anteriores a la apertura.
 */
export function backtest(
  prices: number[],
  o: { side: Side; days: number; rLocal: number; rForeign: number; costs: HedgeCosts; every?: number; warmup?: number },
): BacktestRow[] {
  const r = returnsOf(prices);
  const v = ewmaVariance(r);
  const warm = o.warmup ?? 60;
  const every = o.every ?? 5;
  const opens: number[] = [];
  for (let t = warm; t + o.days < prices.length; t += every) opens.push(t);
  const run = (mix: Mix) =>
    opens.map((t) => {
      const spot = prices[t];
      const market: Market = { spot, rLocal: o.rLocal, rForeign: o.rForeign, vol: Math.max(0.01, Math.sqrt(v[t - 1] * YEAR)) };
      const amount = 1_000_000;
      return lossAt({ side: o.side, amount, days: o.days, ref: spot }, market, o.costs, mix, prices[t + o.days]) / (amount * spot);
    });
  return NAMED_MIXES.map((m) => {
    const losses = run(m.mix);
    return {
      id: m.id,
      name: m.name,
      trades: losses.length,
      meanLoss: losses.length ? losses.reduce((a, b) => a + b, 0) / losses.length : NaN,
      cvar: losses.length ? tail(losses, 0.95).cvar : NaN,
      worst: losses.length ? quantile([...losses].sort((a, b) => a - b), 1) : NaN,
      losses,
    };
  });
}

/** Lee CSV «fecha,tipo de cambio» o una columna de números. Ignora encabezados. */
export function parseSeries(text: string): { prices: number[]; error?: string } {
  const prices: number[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const cells = line.split(/[,;\t]/).map((c) => c.trim().replace(/^"|"$/g, ""));
    const n = Number(cells[cells.length - 1]);
    if (!Number.isFinite(n) || n <= 0) {
      if (prices.length) return { prices: [], error: `Valor no válido en la línea: «${line.slice(0, 40)}»` };
      continue;
    }
    prices.push(n);
  }
  if (prices.length < 200) return { prices: [], error: `Se necesitan al menos 200 días; el archivo trae ${prices.length}.` };
  return { prices };
}
