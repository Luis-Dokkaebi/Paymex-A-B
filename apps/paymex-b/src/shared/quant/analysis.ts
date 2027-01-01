import { DEMO_MARKET, forwardRate, type Market } from "./fx";
import { buildEngine, DEFAULT_POLICY, DEMO_COSTS, evaluate, mixCosts, NAMED_MIXES, strikeFor, type Mix } from "./hedge";
import { DEMO_LOADS, price } from "./pricing";
import { DEFAULT_SPEC, quantile } from "./scenarios";
import type { OperationInput } from "./validate";

export const MODEL_VERSION = "medallion-latam 1.0.0";

/** Indemnización máxima del contrato simulado, fracción del valor protegido. */
export const COVER_LIMIT = 0.15;

/** Análisis completo de una operación. Lo sirve la API de A y es el respaldo local de B. */
export function analyze(op: OperationInput, market: Omit<Market, "spot"> = DEMO_MARKET) {
  const m: Market = { ...market, spot: op.ref };
  const x = { side: op.side, amount: op.amount, days: op.days, ref: op.ref };
  const engine = buildEngine(x, m, DEMO_COSTS, { ...DEFAULT_SPEC, paths: 3000 });
  const sorted = [...engine.finals].sort((a, b) => a - b);
  const f = forwardRate(m, op.days);
  const strategies = NAMED_MIXES.map((n) => {
    const mix: Mix = { forward: n.mix.forward * op.coverage, opcion: n.mix.opcion * op.coverage, futuro: n.mix.futuro * op.coverage };
    const r = evaluate(engine, mix, DEFAULT_POLICY);
    return {
      id: n.id,
      name: n.name,
      note: n.note,
      mix,
      cost: r.cost,
      premium: r.premium,
      margin: r.margin,
      contracts: mixCosts(x, m, DEMO_COSTS, mix).fut.contracts,
      expectedLoss: r.expectedLoss,
      cvar: r.cvar,
    };
  });
  const indicative = price(
    { side: op.side, amount: op.amount, coverage: op.coverage, protected: op.ref, deductible: op.deductible ?? 0, limit: COVER_LIMIT },
    engine.finals,
    op.days,
    DEMO_LOADS,
  );
  return {
    kind: "simulacion" as const,
    model: MODEL_VERSION,
    assumptions: { ...m, policyAlpha: DEFAULT_POLICY.alpha, deductible: op.deductible ?? 0, limit: COVER_LIMIT, costs: DEMO_COSTS, loads: DEMO_LOADS },
    forward: f,
    strike: strikeFor(op.side, f, DEMO_COSTS.strikeGap),
    range: { p5: quantile(sorted, 0.05), p50: quantile(sorted, 0.5), p95: quantile(sorted, 0.95) },
    strategies,
    indicative,
  };
}

export type Analysis = ReturnType<typeof analyze>;
