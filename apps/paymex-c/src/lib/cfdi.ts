import { CURRENCIES } from "@/shared/quant/validate";

export interface Cfdi {
  amount: number;
  currency: string;
  date: string;
  ref: number | null;
}

/** Lee el encabezado de una factura electrónica mexicana (CFDI). No extrae nombres ni RFC. */
export function parseCfdi(xml: string): { ok: true; value: Cfdi } | { ok: false; error: string } {
  const root = /<(?:[\w-]+:)?Comprobante\b([^>]*)>/.exec(xml.replace(/<!--[\s\S]*?-->/g, ""))?.[1];
  if (!root) return { ok: false, error: "El XML no es una factura CFDI." };
  const attr = (k: string) => new RegExp(`\\s${k}\\s*=\\s*["']([^"']*)["']`).exec(root)?.[1].trim() ?? "";
  const type = attr("TipoDeComprobante");
  if (type && type !== "I") return { ok: false, error: "No es una factura de ingreso: puede ser una nota de crédito o un complemento de pago." };
  const currency = attr("Moneda");
  if (currency === "MXN") return { ok: false, error: "La factura está en pesos, así que no tiene exposición cambiaria." };
  if (!CURRENCIES.includes(currency as (typeof CURRENCIES)[number])) return { ok: false, error: `Divisa no admitida: ${currency || "sin dato"}.` };
  const amount = Number(attr("Total"));
  const date = attr("Fecha").slice(0, 10);
  const ref = Number(attr("TipoCambio"));
  if (!(amount > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, error: "Al XML le falta el total o la fecha." };
  return { ok: true, value: { amount, currency, date, ref: ref > 0 && ref < 1000 ? ref : null } };
}
