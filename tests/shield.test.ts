import { describe, expect, it } from "vitest";
import { shield } from "@c/lib/server/shield";
import { evidence } from "@c/lib/server/evidence";
import { acerbiSzekely, dayEs, dayVar, kupiec } from "@c/lib/server/validation";
import { review } from "@c/lib/server/review";
import { mixedEquilibrium, pureEquilibria, solve } from "@c/lib/game";
import { parseCfdi } from "@c/lib/cfdi";
import { illustrative, parseShield, type ShieldInput } from "@c/lib/shield";
import { addDays, alerts, statusOf, summary, type ExposureRecord } from "@c/lib/exposures";
import { gaussian, rng } from "../shared/quant/random";

const op: ShieldInput = { side: "exportador", currency: "USD", amount: 1_000_000, days: 60, ref: 19, coverage: 1, deductible: 0, margin: 0.15, budget: 0.03, upside: false, collateral: true };
const get = (r: ReturnType<typeof shield>, id: string) => r.alternatives.find((a) => a.id === id)!;

describe("FX Shield", () => {
  const r = shield(op);
  it("reproduce el ejemplo: 19.00 → 17.00 son MXN 2,000,000", () => {
    expect(r.notional).toBe(19_000_000);
    expect(r.scenarios).toEqual([19, 18, 17, 16]);
    expect(get(r, "nada").numbers!.scenarios.map(Math.round)).toEqual([0, 1_000_000, 2_000_000, 3_000_000]);
    expect(illustrative("importador", 19)).toEqual([19, 20, 21, 22]);
  });
  it("el forward fija el resultado en todos los escenarios", () => {
    const s = get(r, "forward").numbers!.scenarios;
    s.forEach((v) => expect(v).toBeCloseTo(s[0], 2));
  });
  it("la opción limita la pérdida y conserva la ganancia; el collar la acota", () => {
    const up = shield({ ...op, final: 23 });
    const down = shield({ ...op, final: 15 });
    expect(get(down, "opcion").numbers!.atFinal!).toBeLessThan(get(down, "nada").numbers!.atFinal! * 0.25);
    expect(get(up, "opcion").numbers!.atFinal!).toBeLessThan(-3_000_000);
    expect(get(up, "collar").numbers!.atFinal!).toBeGreaterThan(-1_000_000);
    expect(get(r, "collar").numbers!.cost).toBeLessThan(get(r, "opcion").numbers!.cost);
    expect(get(r, "collar").numbers!.cost).toBeGreaterThan(0);
  });
  it("CVaR ≥ VaR y cubrir reduce el riesgo de cola", () => {
    expect(r.risk.cvar95).toBeGreaterThanOrEqual(r.risk.var95);
    for (const id of ["forward", "opcion", "collar", "factoraje", "futuro"]) expect(get(r, id).numbers!.cvar95).toBeLessThan(r.risk.cvar95);
    expect(r.risk.histogram.reduce((a, b) => a + b.share, 0)).toBeCloseTo(1, 9);
  });
  it("no pone precio al swap ni ofrece factoraje a quien paga", () => {
    expect(get(r, "swap").numbers).toBeNull();
    expect(get(shield({ ...op, side: "importador" }), "factoraje").numbers).toBeNull();
  });
  it("la sugerencia respeta los límites del cliente", () => {
    expect(shield({ ...op, upside: true }).suggested).toBe("opcion");
    expect(shield({ ...op, upside: true, budget: 0.001 }).suggested).toBe("nada");
    const noCollateral = shield({ ...op, collateral: false });
    expect(get(noCollateral, "forward").excluded).toMatch(/garantía/);
    expect(["opcion", "factoraje", "nada"]).toContain(noCollateral.suggested);
    expect(get(shield({ ...op, amount: 5_000 }), "futuro").excluded).toMatch(/contrato estándar/);
  });
  it("es simétrico para importadores y reproducible", () => {
    const i = shield({ ...op, side: "importador" });
    expect(get(i, "nada").numbers!.scenarios[2]).toBeCloseTo(2_000_000, 2);
    expect(get(i, "opcion").numbers!.cvar95).toBeLessThan(i.risk.cvar95);
    expect(shield(op)).toEqual(r);
  });
  it("valida la entrada", () => {
    expect(parseShield(op).ok).toBe(true);
    const bad = parseShield({ ...op, margin: 0, upside: "si", amount: -1, final: 0 });
    expect(bad.ok ? {} : Object.keys(bad.errors).sort()).toEqual(["amount", "final", "margin", "upside"]);
  });
});

describe("teoría de juegos", () => {
  const { game } = shield(op);
  it("con un proveedor el precio es alto; con varios, ajustado", () => {
    expect(solve(game.one)).toMatchObject([{ type: "puro", row: 2, col: 1 }]);
    expect(solve(game.many)).toMatchObject([{ type: "puro", row: 2, col: 0 }]);
  });
  it("resuelve casos conocidos", () => {
    const prisoners: [number, number][][] = [[[-1, -1], [-3, 0]], [[0, -3], [-2, -2]]];
    expect(pureEquilibria(prisoners)).toEqual([{ type: "puro", row: 1, col: 1, margin: 1 }]);
    const pennies: [number, number][][] = [[[1, -1], [-1, 1]], [[-1, 1], [1, -1]], [[-5, 0], [-5, 0]]];
    expect(pureEquilibria(pennies)).toEqual([]);
    expect(mixedEquilibrium(pennies)).toMatchObject({ rows: [0, 1], p: 0.5, q: 0.5 });
  });
});

describe("validación estadística", () => {
  it("Kupiec acepta la tasa correcta y rechaza la incorrecta", () => {
    expect(kupiec(50, 1000).pValue).toBeCloseTo(1, 6);
    expect(kupiec(80, 1000).pValue).toBeLessThan(0.001);
    expect(kupiec(0, 1000).pValue).toBeLessThan(0.001);
    expect(kupiec(7, 100).lr).toBeCloseTo(0.758, 2);
  });
  it("Acerbi-Szekely distingue volatilidad correcta de subestimada", () => {
    const g = gaussian(rng(3));
    const x = Array.from({ length: 2000 }, () => g());
    const one = x.map(() => 1);
    expect(acerbiSzekely(x, one).pValue).toBeGreaterThan(0.05);
    expect(acerbiSzekely(x, one.map(() => 0.7)).pValue).toBe(0);
    expect(dayEs(1)).toBeCloseTo(2.0627, 3);
    expect(dayVar(1)).toBeCloseTo(1.6449, 3);
  });
  it("la evidencia es coherente", () => {
    const e = evidence();
    e.regime.transition.forEach((row) => expect(row.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9));
    expect(e.brier.model).toBeLessThan(e.brier.naive);
  });
  it("el ciclo solo propone cuando hay desviación y nunca se aprueba solo", () => {
    expect(review(false).proposal).toBeNull();
    const s = review(true);
    expect(s.detected).toBe(true);
    expect(s.proposal!.invariants.every((i) => i.ok)).toBe(true);
    expect(s.proposal!.fingerprint).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(s)).not.toMatch(/approved|aprobad/i);
  });
});

describe("factura electrónica", () => {
  const xml = (a: string) => `<?xml version="1.0"?><cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" Version="4.0" ${a}><cfdi:Emisor Nombre="X"/></cfdi:Comprobante>`;
  it("lee monto, moneda, fecha y tipo de cambio", () => {
    expect(parseCfdi(xml('Fecha="2026-12-01T10:00:00" SubTotal="90" Moneda="USD" TipoCambio="18.95" Total="1000.50" TipoDeComprobante="I"'))).toEqual({ ok: true, value: { amount: 1000.5, currency: "USD", date: "2026-12-01", ref: 18.95 } });
  });
  it.each([["<a/>", /no es una factura/], [xml('Moneda="MXN" Total="5" Fecha="2026-12-01T10:00:00"'), /pesos/], [xml('TipoDeComprobante="P" Moneda="XXX"'), /complemento/], [xml('Moneda="USD" Total="0" Fecha="2026-12-01T10:00:00"'), /falta el total/]])("rechaza %#", (t, re) => {
    const p = parseCfdi(t);
    expect(p.ok ? "" : p.error).toMatch(re);
  });
});

describe("monitor", () => {
  const today = "2027-01-01";
  const rec = (o: Partial<ExposureRecord>): ExposureRecord => ({ id: "1", name: "Venta", input: op, due: addDays(today, 60), docs: [{ name: "f", sha256: "x" }], instrument: "forward", estimate: 100, status: "Borrador", quotes: [], ...o });
  it("nada aparece como cubierto sin proveedor", () => {
    const s = summary([rec({}), rec({ status: "Cotización recibida", due: addDays(today, 30) }), rec({ status: "Cancelada" })], today);
    expect(s).toMatchObject({ count: 2, total: 38_000_000, days: 45, confirmed: 0 });
    expect(s.loss).toBeCloseTo(3_800_000, 2);
    expect(summary([], today).days).toBeNull();
    expect(summary([rec({ settled: { rate: 17, open: 1, covered: null } })], today).count).toBe(0);
  });
  it("alerta por vencimiento, cotización y evidencia", () => {
    expect(alerts([rec({})], today)).toEqual([]);
    expect(statusOf(rec({ due: "2026-12-31" }), today)).toBe("Vencida");
    expect(alerts([rec({ due: "2026-12-31" })], today)[0].text).toMatch(/hace 1 día y falta conciliar/);
    const a = alerts([rec({ due: addDays(today, 10), docs: [], quotes: [{ provider: "Banco", cost: 200, firm: true, expires: "2026-12-30" }, { provider: "Otro", cost: 200, firm: true, expires: addDays(today, 2) }] })], today);
    expect(a.map((x) => x.tone)).toEqual(["bad", "warn", "warn", "warn"]);
  });
});
