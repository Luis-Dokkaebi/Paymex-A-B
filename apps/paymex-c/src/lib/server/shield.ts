import { adverseMove, DEMO_MARKET, forwardRate, optionPremium, YEAR, type Market } from "@/shared/quant/fx";
import { buildEngine, DEMO_COSTS, lossAt, mixCosts, strikeFor, type Mix } from "@/shared/quant/hedge";
import { DEFAULT_SPEC, quantile, tail } from "@/shared/quant/scenarios";
import { illustrative, type Alternative, type InstrumentId, type Matrix, type ShieldInput, type ShieldResult } from "../shield";
import { evidence } from "./evidence";

const PATHS = 3000;
/** Supuestos del factoraje de demostración: descuento anual, comisión y aforo. */
const FACTORING = { rate: 0.15, fee: 0.01, advance: 0.9 };
/** Recargos del proveedor en el juego didáctico y probabilidad de ganar la operación si hay competencia. */
const GAME = { low: 0.1, high: 0.3, capital: 0.02, winLow: 0.8, winHigh: 0.15 };

type Loss = (final: number, shock?: number) => number;

export function shield(i: ShieldInput): ShieldResult {
  const m: Market = { ...DEMO_MARKET, spot: i.ref };
  const x = { side: i.side, amount: i.amount, days: i.days, ref: i.ref };
  const c = DEMO_COSTS;
  const e = buildEngine(x, m, c, { ...DEFAULT_SPEC, paths: PATHS });
  const s = i.side === "exportador" ? 1 : -1;
  const h = i.coverage;
  const notional = i.amount * i.ref;
  const scenarios = illustrative(i.side, i.ref);
  const f = forwardRate(m, i.days);
  const grow = 1 + (m.rLocal * i.days) / YEAR;
  const open: Loss = (v) => adverseMove(i.side, i.amount, i.ref, v);

  const single = (key: keyof Mix): { cost: number; loss: Loss } => {
    const mix: Mix = { forward: 0, opcion: 0, futuro: 0, [key]: h };
    const k = mixCosts(x, m, c, mix);
    return { cost: k.forwardCost + k.futureCost + k.premium, loss: (v, z = 0) => lossAt(x, m, c, mix, v, z) };
  };

  const floor = strikeFor(i.side, f, c.strikeGap);
  const cap = strikeFor(i.side, f, -c.strikeGap);
  const buy = optionPremium(s === 1 ? "put" : "call", m, floor, i.days) * (1 + c.optionMarkup);
  const sell = optionPremium(s === 1 ? "call" : "put", m, cap, i.days) * (1 - c.optionMarkup);
  const collarCost = (buy - sell) * i.amount * h;
  const collar: Loss = (v) => open(v) - (Math.max(0, s * (floor - v)) - Math.max(0, s * (v - cap))) * i.amount * h + collarCost * grow;

  const advanced = h * FACTORING.advance;
  const factorCost = notional * advanced * ((FACTORING.rate * i.days) / YEAR + FACTORING.fee);
  const factor: Loss = (v) => open(v) * (1 - advanced) + factorCost;

  const priced: Partial<Record<InstrumentId, { cost: number; loss: Loss }>> = {
    nada: { cost: 0, loss: open },
    forward: single("forward"),
    opcion: single("opcion"),
    collar: { cost: collarCost, loss: collar },
    futuro: single("futuro"),
    ...(s === 1 && { factoraje: { cost: factorCost, loss: factor } }),
  };
  const contracts = mixCosts(x, m, c, { forward: 0, opcion: 0, futuro: h }).fut.contracts;
  const limit = i.budget * notional * h;

  const why = (id: InstrumentId, cost: number): string | undefined => {
    if (id === "nada") return undefined;
    if (id === "futuro" && contracts === 0) return "El monto no alcanza un contrato estándar.";
    if (!i.collateral && (id === "forward" || id === "futuro" || id === "collar")) return "Suele pedir margen o garantía, y dijiste que no puedes aportarla.";
    if (i.upside && id !== "opcion") return "Limita o elimina la ganancia si el tipo de cambio mejora.";
    if (cost > limit) return "Rebasa tu presupuesto de cobertura.";
    return undefined;
  };

  const order: InstrumentId[] = ["nada", "forward", "opcion", "collar", "swap", "factoraje", "futuro"];
  const alternatives = order.map((id): Alternative => {
    const p = priced[id];
    if (!p) return { id, numbers: null, excluded: id === "factoraje" ? "Adelanta cobros: no aplica cuando tú pagas." : "Depende de flujos, tasas y garantías. Solo una cotización le pone precio." };
    const t = tail(e.finals.map((v, k) => p.loss(v, e.basis[k])), 0.95);
    return {
      id,
      excluded: why(id, p.cost),
      numbers: { cost: p.cost, var95: t.var, cvar95: t.cvar, scenarios: scenarios.map((v) => p.loss(v)), ...(i.final !== undefined && { atFinal: p.loss(i.final) }) },
    };
  });
  const suggested = alternatives
    .filter((a) => a.numbers && !a.excluded)
    .sort((a, b) => a.numbers!.cvar95 + a.numbers!.cost - (b.numbers!.cvar95 + b.numbers!.cost))[0].id;

  const losses = e.finals.map((v) => open(v));
  const bare = tail(losses, 0.95);
  const sorted = [...losses].sort((a, b) => a - b);
  const sortedRates = [...e.finals].sort((a, b) => a - b);
  const [lo, hi] = [quantile(sorted, 0.005), quantile(sorted, 0.995)];
  const n = 28;
  const bins = new Array<number>(n).fill(0);
  for (const l of losses) bins[Math.min(n - 1, Math.max(0, Math.floor(((l - lo) / (hi - lo)) * n)))]++;
  const ev = evidence();

  return {
    notional,
    scenarios,
    risk: {
      var95: bare.var,
      cvar95: bare.cvar,
      probAdverse: losses.filter((l) => l > 0).length / losses.length,
      range: [quantile(sortedRates, 0.05), quantile(sortedRates, 0.95)],
      basis: notional * h * c.basisVol,
      histogram: bins.map((b, k) => ({ from: lo + ((hi - lo) * k) / n, to: lo + ((hi - lo) * (k + 1)) / n, share: b / losses.length })),
      paths: PATHS,
    },
    regime: ev.regime,
    volatility: ev.volatility,
    alternatives,
    suggested,
    game: game(i, m, e.finals, f),
  };
}

/** Juego cliente-proveedor: el cliente elige cuánto cubrir con una opción; el proveedor, cuánto cobrar. */
function game(i: ShieldInput, m: Market, finals: number[], f: number): ShieldResult["game"] {
  const s = i.side === "exportador" ? 1 : -1;
  const k = strikeFor(i.side, f, DEMO_COSTS.strikeGap);
  const fair = optionPremium(s === 1 ? "put" : "call", m, k, i.days) * i.amount;
  const client = (h: number, markup: number) =>
    -tail(finals.map((v) => adverseMove(i.side, i.amount, i.ref, v) - Math.max(0, s * (k - v)) * i.amount * h + fair * h * (1 + markup)), 0.95).cvar / 1000;
  const provider = (h: number, markup: number) => (fair * h * (markup - GAME.capital)) / 1000;
  const r = Math.round;
  const build = (many: boolean): Matrix =>
    [0, 0.5, 1].map((h) => {
      const low = client(h, GAME.low);
      const high = client(h, GAME.high);
      return [
        [r(low), r(provider(h, GAME.low) * (many ? GAME.winLow : 1))],
        [r(many ? GAME.winHigh * high + (1 - GAME.winHigh) * low : high), r(provider(h, GAME.high) * (many ? GAME.winHigh : 1))],
      ];
    });
  return { one: build(false), many: build(true) };
}
