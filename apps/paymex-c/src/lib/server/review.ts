import { createHash } from "node:crypto";
import { DEMO_MARKET } from "@/shared/quant/fx";
import { ewmaVariance, returnsOf, syntheticSeries } from "@/shared/quant/volatility";
import { dayVar, kupiec, qlike } from "./validation";
import type { Review } from "../review";

/** Política vigente y candidatas: cuánta memoria usa el estimador de volatilidad. */
const CURRENT = 0.99;
const CANDIDATES = [0.9, 0.94, 0.97, 0.99];
const [START, SHOCK, SPLIT, END] = [60, 500, 620, 900];

/**
 * Una vuelta del ciclo de gobierno sobre datos sintéticos: detectar, proponer, probar en datos que
 * la propuesta no vio y verificar invariantes. Nunca publica: la decisión la toma una persona.
 */
export function review(shock: boolean): Review {
  const base = returnsOf(syntheticSeries(END + 1, 19, DEMO_MARKET.vol, 41).prices);
  const r = base.map((x, t) => (shock && t >= SHOCK ? x * 2.5 : x));
  const vars = new Map(CANDIDATES.map((c) => [c, ewmaVariance(r, c)]));
  const count = (c: number, from: number, to: number) => {
    const v = vars.get(c)!;
    let n = 0;
    for (let t = from; t < to; t++) if (-r[t] > dayVar(Math.sqrt(v[t]))) n++;
    return kupiec(n, to - from);
  };
  const calm = count(CURRENT, START, SHOCK);
  const recent = count(CURRENT, SHOCK, SPLIT);
  const detected = recent.exceptions > recent.expected && recent.pValue < 0.05;
  const head = { detected, baseline: calm, recent };
  if (!detected) return { ...head, proposal: null };

  const err = (c: number, a: number, b: number) => qlike(r, vars.get(c)!, a, b);
  const pick = [...CANDIDATES].sort((a, b) => err(a, SHOCK, SPLIT) - err(b, SHOCK, SPLIT))[0];
  const before = { error: err(CURRENT, SPLIT, END), ...count(CURRENT, SPLIT, END) };
  const after = { error: err(pick, SPLIT, END), ...count(pick, SPLIT, END) };
  const patch = { volatilityMemory: pick };
  const invariants = [
    { name: "El error baja en datos que la propuesta no vio", ok: after.error < before.error },
    { name: "Las excepciones son compatibles con el 5% esperado", ok: after.pValue >= 0.05 },
    { name: "Todos los pronósticos son positivos y finitos", ok: vars.get(pick)!.every((v) => Number.isFinite(v) && v > 0) },
    { name: "Solo cambia la memoria de volatilidad: ni límites ni permisos", ok: Object.keys(patch).every((k) => k === "volatilityMemory") },
  ];
  return {
    ...head,
    proposal: {
      change: pick < CURRENT ? "Dar más peso a los días recientes al estimar la volatilidad" : "Mantener la memoria actual",
      before,
      after,
      invariants,
      fingerprint: createHash("sha256").update(JSON.stringify([shock, patch, before, after])).digest("hex"),
    },
  };
}
