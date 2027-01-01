const nf = (d: number) => new Intl.NumberFormat("es-MX", { minimumFractionDigits: d, maximumFractionDigits: d });
const zero = (v: number, d: number) => (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v);

export const fmt = (v: number, d = 0) => nf(d).format(zero(v, d)).replace("-", "−");
export const mxn = (v: number) => (zero(v, 0) < 0 ? "−" : "") + "MXN " + fmt(Math.abs(v));
export const money = (v: number, c: string) => (zero(v, 0) < 0 ? "−" : "") + c + " " + fmt(Math.abs(v));
export const pct = (v: number, d = 0) => fmt(v * 100, d) + "%";
export const rate = (v: number) => fmt(v, 2);
/** 2.6 M, 520 k. */
export const compact = (v: number) => {
  const a = Math.abs(v);
  const s = v < 0 && a >= 500 ? "−" : "";
  if (a >= 999_500) return s + fmt(a / 1e6, a >= 9_950_000 ? 1 : 2) + " M";
  if (a >= 1_000) return s + fmt(a / 1e3) + " k";
  return (v < 0 && a >= 0.5 ? "−" : "") + fmt(a);
};
