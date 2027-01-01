import { describe, expect, it, vi } from "vitest";
import { estimate } from "@b/lib/engine";
import { parseContact } from "@b/lib/contact";
import { addDays, alertsFor, daysLeft, demoRecords, totals } from "@b/lib/records";
import { PROVIDERS } from "@b/lib/providers";
import { analyze } from "@/shared/quant/analysis";
import { VENTURE as VB } from "@b/lib/venture";
import { VENTURE as VA } from "@a/lib/venture";
import type { OperationInput } from "@/shared/quant/validate";

const op: OperationInput = { side: "exportador", currency: "USD", amount: 1e6, days: 60, ref: 19.6, coverage: 0.8, deductible: 0 };

describe("puente con el motor A", () => {
  it("usa el motor A con llave y lo declara", async () => {
    const fetcher = vi.fn(async () => Response.json({ ...analyze(op), calculatedAt: "x" }));
    const r = await estimate(op, { url: "https://a.test", key: "k", fetcher: fetcher as unknown as typeof fetch });
    expect(r.source).toBe("motor-a");
    const [url, init] = fetcher.mock.calls[0] as unknown as [URL, RequestInit];
    expect(String(url)).toBe("https://a.test/api/v1/analyze");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer k");
  });
  it("si A falla o no está configurado, calcula local y lo declara", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const down = (async () => { throw new Error("x"); }) as unknown as typeof fetch;
    const no = (async () => new Response("", { status: 401 })) as unknown as typeof fetch;
    const junk = (async () => Response.json({ kind: "otra" })) as unknown as typeof fetch;
    for (const fetcher of [down, no, junk]) expect((await estimate(op, { url: "https://a.test", key: "k", fetcher })).source).toBe("local");
    expect((await estimate(op)).source).toBe("local");
  });
});

describe("reglas del producto", () => {
  it("no hay proveedores inventados", () => expect(PROVIDERS).toHaveLength(0));
  it("el contacto exige datos válidos y consentimiento", () => {
    const ok = { name: "A", company: "B", email: "a@b.mx", consent: true };
    expect(parseContact(ok).ok).toBe(true);
    for (const bad of [{ ...ok, email: "a@b" }, { ...ok, consent: false }, { ...ok, name: " " }, null]) expect(parseContact(bad).ok).toBe(false);
  });
  it("más deducible cuesta menos", () => {
    expect(analyze({ ...op, deductible: 0.03 }).indicative.total).toBeLessThan(analyze(op).indicative.total);
  });
});

describe("panel", () => {
  const today = "2027-01-01";
  it("calcula días sin depender de la zona horaria", () => {
    expect(addDays("2027-02-27", 2)).toBe("2027-03-01");
    expect(daysLeft("2027-03-02", today)).toBe(60);
  });
  it("avisa por vencimiento y por falta de factura", () => {
    const a = alertsFor(demoRecords(today), today);
    expect(a.map((x) => x.id)).toEqual(["demo-2p", "demo-2d"]);
    expect(alertsFor(demoRecords(today), "2027-02-01")[1].text + alertsFor(demoRecords(today), "2027-01-14")[0].text).toMatch(/vencido/);
  });
  it("separa cobros y pagos", () => {
    const t = totals(demoRecords(today));
    expect(t.receivable).toBeCloseTo(1_240_000 * 19.6, 4);
    expect(t.payable).toBeCloseTo(500_000 * 19.6, 4);
  });
  it("los datos de ejemplo se declaran demo", () => expect(demoRecords(today).every((r) => r.demo)).toBe(true));
});

describe("entradas de venture-n4", () => {
  it.each([VA, VB])("$id tiene la forma que pide el componente", (v) => {
    const ag = v.ag as unknown[][];
    expect(ag.length).toBeGreaterThanOrEqual(4);
    expect(ag.length).toBeLessThanOrEqual(8);
    ag.forEach((a) => expect(a).toHaveLength(5));
    expect((v.phone as { campos: unknown[] }).campos).toHaveLength(4);
    expect(JSON.stringify(v)).not.toMatch(/garantizamos|rendimiento garantizado|alianza firmada/i);
  });
});
