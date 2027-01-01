import { forwardRate, optionPremium, YEAR, type Market, type Side } from "./fx";
import { simulateFinals, tail, type ScenarioSpec } from "./scenarios";

export type Instrument = "forward" | "opcion" | "futuro";

/** Costos y parámetros de instrumento. Supuestos editables, no cotizaciones. */
export interface HedgeCosts {
  /** Spread del forward sobre la tasa teórica, fracción del nocional. */
  forwardSpread: number;
  /** Recargo sobre la prima teórica de la opción. */
  optionMarkup: number;
  /** Comisión y deslizamiento del futuro, fracción del nocional. */
  futureCost: number;
  /** Desviación estándar del riesgo de base al cierre, fracción del tipo de cambio. */
  basisVol: number;
  /** Margen inicial como fracción del nocional. */
  futureMargin: number;
  forwardMargin: number;
  /** Nocional de un contrato de futuro en divisa. */
  contractSize: number;
  /** Strike de la opción frente al forward: 0.02 = 2% fuera del dinero. */
  strikeGap: number;
}

export const DEMO_COSTS: HedgeCosts = {
  forwardSpread: 0.003,
  optionMarkup: 0.15,
  futureCost: 0.0015,
  basisVol: 0.006,
  futureMargin: 0.06,
  forwardMargin: 0.03,
  contractSize: 25_000,
  strikeGap: 0.02,
};

export interface Exposure {
  side: Side;
  /** Importe en divisa, positivo. */
  amount: number;
  days: number;
  ref: number;
}

/** Fracciones de la exposición cubiertas con cada instrumento. */
export interface Mix {
  forward: number;
  opcion: number;
  futuro: number;
}

export interface MixResult {
  mix: Mix;
  coverage: number;
  /** Costo conocido al contratar: spreads, comisiones y prima. */
  cost: number;
  premium: number;
  margin: number;
  /** Pérdida media frente a la referencia, neta de cobertura y costo. */
  expectedLoss: number;
  var: number;
  cvar: number;
  worst: number;
  best: number;
  objective: number;
  losses: number[];
}

export interface Policy {
  alpha: number;
  lambda: number;
  gamma: number;
  /** Penalización por unidad de margen usado. */
  liquidity: number;
  maxMargin: number;
  maxPremium: number;
  maxCoverage: number;
  /** Tope de cobertura con una misma contraparte OTC (forward + opción). */
  maxCounterparty: number;
}

export const DEFAULT_POLICY: Policy = {
  alpha: 0.975,
  lambda: 1,
  gamma: 1,
  liquidity: 0.1,
  maxMargin: 900_000,
  maxPremium: 500_000,
  maxCoverage: 1,
  maxCounterparty: 0.8,
};

export interface Engine {
  exposure: Exposure;
  market: Market;
  costs: HedgeCosts;
  finals: number[];
  basis: number[];
}

/** Error de base reproducible: se deriva del índice, independiente del tipo de cambio final. */
function basisShocks(n: number, seed: number): number[] {
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let h = (i + 1 + seed) >>> 0;
    const next = () => {
      h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
      h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
      h = (h ^ (h >>> 15)) >>> 0;
      return (h + 1) / 4294967297;
    };
    out[i] = Math.sqrt(-2 * Math.log(next())) * Math.cos(2 * Math.PI * next());
  }
  return out;
}

export function buildEngine(exposure: Exposure, market: Market, costs: HedgeCosts, spec: ScenarioSpec): Engine {
  return {
    exposure,
    market,
    costs,
    finals: simulateFinals(market, exposure.days, spec),
    basis: basisShocks(spec.paths, spec.seed),
  };
}

export function strikeFor(side: Side, f: number, gap: number): number {
  return side === "exportador" ? f * (1 - gap) : f * (1 + gap);
}

/** Futuros enteros: la cantidad cubierta se redondea al tamaño de contrato. */
export function futureUnits(amount: number, fraction: number, size: number) {
  const contracts = Math.round((amount * fraction) / size);
  return { contracts, units: contracts * size };
}

/** Costos fijos y de colateral de una mezcla. */
export function mixCosts(x: Exposure, market: Market, c: HedgeCosts, mix: Mix) {
  const f = forwardRate(market, x.days);
  const k = strikeFor(x.side, f, c.strikeGap);
  const unit = optionPremium(x.side === "exportador" ? "put" : "call", market, k, x.days) * (1 + c.optionMarkup);
  const fut = futureUnits(x.amount, mix.futuro, c.contractSize);
  const premium = unit * x.amount * mix.opcion;
  return {
    f,
    k,
    fut,
    premium,
    premiumFV: premium * (1 + (market.rLocal * x.days) / YEAR),
    forwardCost: f * c.forwardSpread * x.amount * mix.forward,
    futureCost: f * c.futureCost * fut.units,
    margin: f * c.forwardMargin * x.amount * mix.forward + f * c.futureMargin * fut.units,
  };
}

/** Pérdida frente a la referencia, en moneda local, para un tipo de cambio final. */
export function lossAt(x: Exposure, market: Market, c: HedgeCosts, mix: Mix, final: number, basisShock = 0): number {
  const s = x.side === "exportador" ? 1 : -1;
  const k = mixCosts(x, market, c, mix);
  return lossFrom(x, s, mix, k, c.basisVol, final, basisShock);
}

function lossFrom(
  x: Exposure,
  s: 1 | -1,
  mix: Mix,
  k: ReturnType<typeof mixCosts>,
  basisVol: number,
  final: number,
  shock: number,
): number {
  const open = s * (x.ref - final) * x.amount;
  const fwd = s * (k.f - final) * x.amount * mix.forward;
  const opt = Math.max(0, s * (k.k - final)) * x.amount * mix.opcion;
  const fut = s * (k.f - final * (1 + basisVol * shock)) * k.fut.units;
  return open - fwd - opt - fut + k.forwardCost + k.futureCost + k.premiumFV;
}

export function evaluate(e: Engine, mix: Mix, policy: Policy): MixResult {
  const { exposure: x, market, costs: c } = e;
  const s = x.side === "exportador" ? 1 : -1;
  const k = mixCosts(x, market, c, mix);
  const losses = e.finals.map((v, i) => lossFrom(x, s, mix, k, c.basisVol, v, e.basis[i]));
  const t = tail(losses, policy.alpha);
  let sum = 0;
  let worst = -Infinity;
  let best = Infinity;
  for (const l of losses) {
    sum += l;
    if (l > worst) worst = l;
    if (l < best) best = l;
  }
  const expectedLoss = sum / losses.length;
  const cost = k.forwardCost + k.futureCost + k.premium;
  return {
    mix,
    coverage: mix.forward + mix.opcion + k.fut.units / x.amount,
    cost,
    premium: k.premium,
    margin: k.margin,
    expectedLoss,
    var: t.var,
    cvar: t.cvar,
    worst,
    best,
    objective: expectedLoss + policy.lambda * t.cvar + policy.gamma * cost + policy.liquidity * k.margin,
    losses,
  };
}

/** Motivos por los que una mezcla incumple la política. Vacío = admisible. */
export function violations(r: MixResult, p: Policy): string[] {
  const v: string[] = [];
  const eps = 1e-9;
  if (r.coverage > p.maxCoverage + eps) v.push("Cobertura superior al límite");
  if (r.margin > p.maxMargin + eps) v.push("Margen superior al límite");
  if (r.premium > p.maxPremium + eps) v.push("Prima superior al presupuesto");
  if (r.mix.forward + r.mix.opcion > p.maxCounterparty + eps) v.push("Concentración por contraparte");
  return v;
}

export interface Optimum {
  best: MixResult;
  /** Objetivo de la mejor mezcla en cada distribución evaluada. */
  byDistribution: { name: string; objective: number; cvar: number }[];
  evaluated: number;
  rejected: number;
}

/** Distribuciones plausibles para la optimización robusta. */
export const AMBIGUITY: { name: string; patch: Partial<ScenarioSpec> }[] = [
  { name: "Base", patch: {} },
  { name: "Volatilidad ×1.5", patch: { volScale: 1.5 } },
  { name: "Apreciación 8% anual", patch: { drift: -0.08 } },
  { name: "Depreciación 8% anual", patch: { drift: 0.08 } },
  { name: "Inicio en estrés", patch: { start: [0, 0.2, 0.8] } },
];

/**
 * Busca en una malla la mezcla que minimiza el peor objetivo entre distribuciones (min-max),
 * o el objetivo base si `robust` es falso. La mezcla sin cobertura siempre es candidata.
 */
export function optimize(
  x: Exposure,
  market: Market,
  costs: HedgeCosts,
  spec: ScenarioSpec,
  policy: Policy,
  robust = true,
  step = 0.1,
): Optimum {
  const set = (robust ? AMBIGUITY : AMBIGUITY.slice(0, 1)).map((d) => ({
    name: d.name,
    engine: buildEngine(x, market, costs, { ...spec, ...d.patch }),
  }));
  const n = Math.round(1 / step);
  let best: { r: MixResult; score: number; by: Optimum["byDistribution"] } | null = null;
  let evaluated = 0;
  let rejected = 0;
  for (let i = 0; i <= n; i++)
    for (let j = 0; i + j <= n; j++)
      for (let k = 0; i + j + k <= n; k++) {
        const mix: Mix = { forward: i / n, opcion: j / n, futuro: k / n };
        // Filtro barato antes de simular: costos y margen no dependen del escenario.
        const c = mixCosts(x, market, costs, mix);
        const probe = { mix, coverage: mix.forward + mix.opcion + c.fut.units / x.amount, margin: c.margin, premium: c.premium };
        if (violations(probe as MixResult, policy).length) {
          rejected++;
          continue;
        }
        evaluated++;
        const rs = set.map((d) => ({ name: d.name, r: evaluate(d.engine, mix, policy) }));
        const score = Math.max(...rs.map((q) => q.r.objective));
        if (!best || score < best.score - 1e-6)
          best = { r: rs[0].r, score, by: rs.map((q) => ({ name: q.name, objective: q.r.objective, cvar: q.r.cvar })) };
      }
  return { best: best!.r, byDistribution: best!.by, evaluated, rejected };
}

export const NAMED_MIXES: { id: string; name: string; note: string; mix: Mix }[] = [
  { id: "nada", name: "Sin cobertura", note: "Conserva todo el riesgo y todo el beneficio.", mix: { forward: 0, opcion: 0, futuro: 0 } },
  { id: "forward", name: "Forward", note: "Fija el tipo de cambio. Obliga aunque el mercado mejore.", mix: { forward: 1, opcion: 0, futuro: 0 } },
  { id: "opcion", name: "Opción", note: "Pone un piso o techo. Cuesta prima y conserva el beneficio.", mix: { forward: 0, opcion: 1, futuro: 0 } },
  { id: "futuro", name: "Futuros", note: "Contrato estándar: margen diario, redondeo y riesgo de base.", mix: { forward: 0, opcion: 0, futuro: 1 } },
  { id: "mitad", name: "Mitad forward, mitad opción", note: "Fija una parte y deja abierta la otra con piso.", mix: { forward: 0.5, opcion: 0.5, futuro: 0 } },
];
