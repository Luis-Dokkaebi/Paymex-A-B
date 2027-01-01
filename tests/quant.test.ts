import { describe, expect, it } from "vitest";
import { adverseMove, DEMO_MARKET, forwardRate, normCdf, optionPremium, simpleCoverage } from "@/shared/quant/fx";
import { DEFAULT_SPEC, quantile, simulateFinals, tail } from "@/shared/quant/scenarios";
import { buildEngine, DEFAULT_POLICY, DEMO_COSTS, evaluate, futureUnits, lossAt, optimize, violations } from "@/shared/quant/hedge";
import { DEMO_LOADS, indemnity, price, type Cover } from "@/shared/quant/pricing";
import { netExposure, type Operation } from "@/shared/quant/portfolio";
import { compareVolatility, ewmaVariance, filterRegimes, fitGarch, returnsOf, syntheticSeries } from "@/shared/quant/volatility";
import { backtest, parseSeries } from "@/shared/quant/backtest";
import { parseOperation } from "@/shared/quant/validate";
import { analyze } from "@/shared/quant/analysis";
import { compact, mxn } from "@/shared/quant/format";

const x = { side: "exportador" as const, amount: 1_000_000, days: 60, ref: 19.6 };
const none = { forward: 0, opcion: 0, futuro: 0 };

describe("ejemplos del documento maestro", () => {
  it("19.60 → 17.00 son MXN 2,600,000; → 16.00 son MXN 3,600,000", () => {
    expect(adverseMove("exportador", 1e6, 19.6, 17)).toBeCloseTo(2_600_000, 4);
    expect(adverseMove("exportador", 1e6, 19.6, 16)).toBeCloseTo(3_600_000, 4);
  });
  it("80% cubierto compensa 2,080,000 y deja 520,000", () => {
    const r = simpleCoverage("exportador", 1e6, 19.6, 17, 0.8);
    expect(r.compensation).toBeCloseTo(2_080_000, 4);
    expect(r.residual).toBeCloseTo(520_000, 4);
  });
  it("el importador pierde cuando el dólar sube", () => {
    expect(adverseMove("importador", 5e5, 19.6, 21)).toBeCloseTo(700_000, 4);
    expect(simpleCoverage("importador", 5e5, 19.6, 18, 1).loss).toBe(0);
  });
});

describe("valuación", () => {
  it("normCdf coincide con valores conocidos", () => {
    expect(normCdf(0)).toBeCloseTo(0.5, 7);
    expect(normCdf(1.96)).toBeCloseTo(0.9750021, 6);
    expect(normCdf(-1)).toBeCloseTo(0.1586553, 6);
  });
  it("cumple paridad put-call sobre el forward", () => {
    const k = 19.9;
    const f = forwardRate(DEMO_MARKET, 60);
    const df = 1 / (1 + (0.07 * 60) / 365);
    expect(optionPremium("call", DEMO_MARKET, k, 60) - optionPremium("put", DEMO_MARKET, k, 60)).toBeCloseTo(df * (f - k), 6);
  });
  it("con volatilidad cero vale el intrínseco descontado", () => {
    const m = { ...DEMO_MARKET, vol: 0 };
    expect(optionPremium("put", m, 21, 60)).toBeCloseTo((21 - forwardRate(m, 60)) / (1 + (0.07 * 60) / 365), 9);
  });
});

describe("escenarios", () => {
  it("son reproducibles y se centran en el forward", () => {
    const a = simulateFinals(DEMO_MARKET, 60, DEFAULT_SPEC);
    expect(simulateFinals(DEMO_MARKET, 60, DEFAULT_SPEC)).toEqual(a);
    expect(a.reduce((p, q) => p + q, 0) / a.length).toBeCloseTo(forwardRate(DEMO_MARKET, 60), 8);
  });
  it("más plazo abre el rango", () => {
    const w = (d: number) => {
      const s = simulateFinals(DEMO_MARKET, d, DEFAULT_SPEC).sort((a, b) => a - b);
      return quantile(s, 0.95) - quantile(s, 0.05);
    };
    expect(w(30)).toBeLessThan(w(60));
    expect(w(60)).toBeLessThan(w(90));
  });
  it("CVaR ≥ VaR y se calcula sobre la cola", () => {
    const t = tail([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.8);
    expect(t).toEqual({ var: 9, cvar: 9.5 });
  });
});

describe("cobertura", () => {
  const e = buildEngine(x, DEMO_MARKET, DEMO_COSTS, DEFAULT_SPEC);
  it("el forward total deja el mismo resultado en todo escenario", () => {
    const r = evaluate(e, { ...none, forward: 1 }, DEFAULT_POLICY);
    expect(r.worst - r.best).toBeLessThan(1e-3);
  });
  it("la opción limita la pérdida y conserva el beneficio", () => {
    const r = evaluate(e, { ...none, opcion: 1 }, DEFAULT_POLICY);
    const n = evaluate(e, none, DEFAULT_POLICY);
    expect(r.cvar).toBeLessThan(n.cvar);
    expect(r.best).toBeLessThan(0);
    expect(r.worst).toBeCloseTo(lossAt(x, DEMO_MARKET, DEMO_COSTS, { ...none, opcion: 1 }, 10), 2);
  });
  it("los futuros dejan riesgo de base y se redondean a contratos", () => {
    const r = evaluate(e, { ...none, futuro: 1 }, DEFAULT_POLICY);
    expect(r.worst - r.best).toBeGreaterThan(1000);
    expect(futureUnits(1_010_000, 1, 25_000)).toEqual({ contracts: 40, units: 1_000_000 });
  });
  it("es simétrica para el importador", () => {
    const i = { ...x, side: "importador" as const };
    expect(lossAt(i, DEMO_MARKET, { ...DEMO_COSTS, forwardSpread: 0 }, { ...none, forward: 1 }, 25)).toBeCloseTo(
      (forwardRate(DEMO_MARKET, 60) - 19.6) * 1e6,
      4,
    );
  });
  it("el óptimo respeta la política y no es peor que no cubrir", () => {
    const spec = { ...DEFAULT_SPEC, paths: 500 };
    const o = optimize(x, DEMO_MARKET, DEMO_COSTS, spec, DEFAULT_POLICY);
    expect(violations(o.best, DEFAULT_POLICY)).toEqual([]);
    expect(o.rejected).toBeGreaterThan(0);
    const worst = Math.max(...o.byDistribution.map((d) => d.objective));
    const bare = optimize(x, DEMO_MARKET, DEMO_COSTS, spec, { ...DEFAULT_POLICY, maxCoverage: 0 });
    expect(bare.best.mix).toEqual(none);
    expect(worst).toBeLessThanOrEqual(Math.max(...bare.byDistribution.map((d) => d.objective)));
  });
});

describe("precio indicativo", () => {
  const c: Cover = { side: "exportador", amount: 1e6, coverage: 0.8, protected: 19.6, deductible: 0.01, limit: 0.1 };
  it("respeta deducible y límite", () => {
    expect(indemnity(c, 19.5)).toBe(0);
    expect(indemnity(c, 19)).toBeCloseTo((0.6 - 0.196) * 8e5, 4);
    expect(indemnity(c, 10)).toBeCloseTo(1.96 * 8e5, 4);
    expect(indemnity(c, 25)).toBe(0);
  });
  it("el total es la suma de componentes y crece con la cobertura", () => {
    const f = simulateFinals(DEMO_MARKET, 60, DEFAULT_SPEC);
    const p = price(c, f, 60, DEMO_LOADS);
    expect(p.lines.reduce((a, l) => a + l.value, 0)).toBeCloseTo(p.total, 4);
    expect(p.total).toBeGreaterThan(p.expected);
    expect(price({ ...c, coverage: 1 }, f, 60, DEMO_LOADS).total).toBeCloseTo(p.total / 0.8, 3);
  });
});

describe("cobertura natural", () => {
  const op = (side: Operation["side"], amount: number, days: number, currency = "USD"): Operation => ({ id: "", name: "", side, amount, days, currency, ref: 19.6 });
  it("solo compensa dentro de la misma ventana y divisa", () => {
    const n = netExposure([op("exportador", 100, 20), op("importador", 60, 25), op("importador", 40, 80), op("importador", 999, 20, "EUR")]);
    expect(n.netted).toBe(60);
    expect(n.residual).toBe(80);
    expect(n.gross).toBe(200);
  });
});

describe("volatilidad y backtest", () => {
  const { prices } = syntheticSeries(700, 19.6, 0.12, 5);
  const r = returnsOf(prices);
  it("los filtros no usan información futura", () => {
    const cut = 400;
    const altered = [...r.slice(0, cut), ...r.slice(cut).map((v) => v * 9)];
    expect(filterRegimes(altered, 0.12).slice(0, cut)).toEqual(filterRegimes(r, 0.12).slice(0, cut));
    expect(ewmaVariance(altered).slice(0, cut + 1)).toEqual(ewmaVariance(r).slice(0, cut + 1));
    const a = compareVolatility(r);
    const b = compareVolatility([...r.slice(0, a.split), ...r.slice(a.split).map((v) => v * 9)]);
    a.scores.forEach((s, i) => expect(b.scores[i].forecast[a.split]).toBeCloseTo(s.forecast[a.split], 12));
  });
  it("las probabilidades de régimen suman 1", () => {
    filterRegimes(r, 0.12).forEach((p) => expect(p[0] + p[1] + p[2]).toBeCloseTo(1, 9));
  });
  it("GARCH ajustado es estacionario", () => {
    const g = fitGarch(r);
    expect(g.alpha + g.beta).toBeLessThan(1);
    expect(g.omega).toBeGreaterThan(0);
  });
  it("el forward reduce la cola frente a no cubrir", () => {
    const b = backtest(prices, { side: "exportador", days: 60, rLocal: 0.07, rForeign: 0.04, costs: DEMO_COSTS });
    expect(b.find((q) => q.id === "forward")!.cvar).toBeLessThan(b.find((q) => q.id === "nada")!.cvar);
    expect(b[0].trades).toBeGreaterThan(50);
  });
  it("lee CSV y rechaza series cortas o rotas", () => {
    expect(parseSeries("fecha,fix\n" + prices.map((p, i) => `d${i},${p}`).join("\n")).prices).toHaveLength(700);
    expect(parseSeries("1\n2").error).toMatch(/200/);
    expect(parseSeries("1\nhola").error).toMatch(/no válido/);
  });
});

describe("entrada y formato", () => {
  const ok = { side: "exportador", currency: "USD", amount: 1e6, days: 60, ref: 19.6, coverage: 0.8 };
  it("acepta lo válido y explica lo inválido", () => {
    expect(parseOperation(ok).ok).toBe(true);
    for (const bad of [null, {}, { ...ok, amount: "1" }, { ...ok, amount: NaN }, { ...ok, days: 1.5 }, { ...ok, coverage: 2 }, { ...ok, currency: "XXX" }])
      expect(parseOperation(bad).ok).toBe(false);
  });
  it("el análisis se declara simulación", () => {
    const a = analyze({ ...ok, side: "exportador" });
    expect(a.kind).toBe("simulacion");
    expect(a.strategies).toHaveLength(5);
    expect(a.range.p5).toBeLessThan(a.range.p95);
  });
  it("no muestra menos cero", () => {
    expect(mxn(-0.2)).toBe("MXN 0");
    expect(compact(-2_600_000)).toBe("−2.60 M");
  });
});
