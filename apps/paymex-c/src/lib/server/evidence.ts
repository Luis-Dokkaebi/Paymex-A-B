import { DEMO_MARKET } from "@/shared/quant/fx";
import { REGIMES } from "@/shared/quant/scenarios";
import { compareVolatility, ewmaVariance, filterRegimes, returnsOf, syntheticSeries } from "@/shared/quant/volatility";
import { acerbiSzekely, dayVar, kupiec } from "./validation";

const DAYS = 1000;
const WARM = 60;
const argmax = (p: number[]) => p.indexOf(Math.max(...p));

/** Medición sobre una serie sintética reproducible. Nada de aquí describe al mercado real. */
function build() {
  const { prices, states } = syntheticSeries(DAYS, 19, DEMO_MARKET.vol, 20270101);
  const r = returnsOf(prices);
  const filtered = filterRegimes(r, DEMO_MARKET.vol);
  const k = REGIMES.length;
  const counts = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  for (let t = 1; t < filtered.length; t++) counts[argmax(filtered[t - 1])][argmax(filtered[t])]++;
  const transition = counts.map((row, i) => {
    const s = row.reduce((a, b) => a + b, 0);
    return s ? row.map((c) => c / s) : row.map((_, j) => (i === j ? 1 : 0));
  });
  // Brier multiclase frente a asignar siempre la frecuencia media de cada régimen.
  const truth = states.slice(1);
  const freq = Array.from({ length: k }, (_, j) => truth.filter((s) => s === j).length / truth.length);
  const brier = (f: (t: number) => number[]) => truth.reduce((a, s, t) => a + f(t).reduce((b, p, j) => b + (p - (j === s ? 1 : 0)) ** 2, 0), 0) / truth.length;
  const sd = ewmaVariance(r).map(Math.sqrt).slice(WARM);
  const loss = r.slice(WARM).map((x) => -x);
  const half = Math.floor(r.length / 2);
  const vols = compareVolatility(r).scores;
  return {
    days: DAYS,
    regime: { probabilities: filtered[filtered.length - 1], transition, days: DAYS },
    volatility: vols.map((s) => ({ model: s.model, annual: s.next, error: s.qlike })),
    brier: { model: brier((t) => filtered[t]), naive: brier(() => freq) },
    kupiec: kupiec(loss.filter((l, i) => l > dayVar(sd[i])).length, loss.length),
    acerbi: acerbiSzekely(loss, sd),
    stability: [r.slice(0, half), r.slice(half)].map((x) => compareVolatility(x).scores.find((s) => s.model === "GARCH(1,1)")!.next),
  };
}

let cache: ReturnType<typeof build> | undefined;
export const evidence = () => (cache ??= build());
