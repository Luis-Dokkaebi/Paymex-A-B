export type Side = "exportador" | "importador";

/** Base de conteo de días para plazos y volatilidad. */
export const YEAR = 365;

/** Supuestos de mercado. Ninguno es un dato observado: se editan en pantalla. */
export interface Market {
  /** Tipo de cambio de referencia, moneda local por unidad de divisa. */
  spot: number;
  /** Tasa anual simple en moneda local. */
  rLocal: number;
  /** Tasa anual simple en la divisa. */
  rForeign: number;
  /** Volatilidad anualizada. */
  vol: number;
}

/** 19.60 viene del ejemplo del documento maestro; tasas y volatilidad son supuestos de simulación. */
export const DEMO_MARKET: Market = { spot: 19.6, rLocal: 0.07, rForeign: 0.04, vol: 0.12 };

/** Forward teórico por paridad cubierta de tasas. */
export function forwardRate(m: Market, days: number): number {
  const t = days / YEAR;
  return (m.spot * (1 + m.rLocal * t)) / (1 + m.rForeign * t);
}

export function normCdf(x: number): number {
  // Zelen y Severo (26.2.17), error absoluto < 7.5e-8.
  const k = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI);
  const p = d * k * (0.31938153 + k * (-0.356563782 + k * (1.781477937 + k * (-1.821255978 + k * 1.330274429))));
  return x >= 0 ? 1 - p : p;
}

/** Prima Garman-Kohlhagen por unidad de divisa (valorada sobre el forward, pagada hoy). */
export function optionPremium(kind: "call" | "put", m: Market, strike: number, days: number): number {
  const t = days / YEAR;
  const f = forwardRate(m, days);
  const df = 1 / (1 + m.rLocal * t);
  const s = m.vol * Math.sqrt(t);
  const intrinsic = Math.max(0, kind === "call" ? f - strike : strike - f);
  if (s <= 0) return df * intrinsic;
  const d1 = (Math.log(f / strike) + (s * s) / 2) / s;
  const d2 = d1 - s;
  return kind === "call"
    ? df * (f * normCdf(d1) - strike * normCdf(d2))
    : df * (strike * normCdf(-d2) - f * normCdf(-d1));
}

/**
 * Diferencia adversa en moneda local frente a la referencia.
 * Positiva = el cliente queda peor; negativa = queda mejor.
 */
export function adverseMove(side: Side, amount: number, ref: number, final: number): number {
  return side === "exportador" ? amount * (ref - final) : amount * (final - ref);
}

/** Aritmética del ejemplo del documento: compensación teórica y pérdida residual bruta. */
export function simpleCoverage(side: Side, amount: number, ref: number, final: number, coverage: number) {
  const loss = Math.max(0, adverseMove(side, amount, ref, final));
  const compensation = loss * coverage;
  return { loss, compensation, residual: loss - compensation };
}
