import { normCdf, YEAR } from "@/shared/quant/fx";
import { gaussian, rng } from "@/shared/quant/random";

/** Cuantil normal al 95%. */
export const Z95 = 1.644853627;
const TAIL = 0.05;
/** VaR y pérdida esperada en la cola (ES) a un día, normales con la volatilidad dada. */
export const dayVar = (sd: number) => Z95 * sd;
export const dayEs = (sd: number) => (sd * Math.exp((-Z95 * Z95) / 2)) / Math.sqrt(2 * Math.PI) / TAIL;

/** Kupiec: ¿el número de excepciones es compatible con la probabilidad p? */
export function kupiec(exceptions: number, n: number, p = TAIL) {
  const x = exceptions;
  const l = (q: number) => (x ? x * Math.log(q) : 0) + (n - x ? (n - x) * Math.log(1 - q) : 0);
  const lr = Math.max(0, -2 * (l(p) - l(Math.min(1, Math.max(0, x / n)))));
  return { exceptions, expected: n * p, n, lr, pValue: 2 * (1 - normCdf(Math.sqrt(lr))) };
}

const z2 = (loss: number[], sd: number[]) => 1 - loss.reduce((a, l, i) => a + (l > dayVar(sd[i]) ? l / dayEs(sd[i]) : 0), 0) / (loss.length * TAIL);

/** Acerbi-Szekely (prueba 2) para ES. Cerca de 0 es correcto; negativo = se subestimó la cola. p-valor por simulación. */
export function acerbiSzekely(loss: number[], sd: number[], sims = 400, seed = 7) {
  const z = z2(loss, sd);
  const g = gaussian(rng(seed));
  let worse = 0;
  for (let s = 0; s < sims; s++) if (z2(sd.map((v) => v * g()), sd) <= z) worse++;
  return { z, pValue: worse / sims };
}

export const annual = (v: number) => Math.sqrt(v * YEAR);

/** Error de pronóstico de varianza (QLIKE). Menor es mejor. */
export const qlike = (r: number[], v: number[], from: number, to: number) => {
  let q = 0;
  for (let t = from; t < to; t++) q += Math.log(v[t]) + (r[t] * r[t]) / v[t];
  return q / (to - from);
};
