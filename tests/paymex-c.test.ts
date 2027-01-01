import { describe, expect, it } from "vitest";
import { ASSUMED, KIND_LABEL, monthlyAverage, perClient, PMF, REPORTED } from "@c/lib/metrics";
import { arr, cac, compound, grossProfit, lifetime, ltv, payback, ratio, reconcile, requiredAdds } from "@c/lib/unit";
import { blended, channelCac, CHANNELS, emptyRow, evidence } from "@c/lib/channels";
import { cohorts, parseClients, renewals, retentionAt, revenue, TEMPLATE } from "@c/lib/cohorts";

const today = "2027-01-01";
const csv = (...rows: string[]) => TEMPLATE + rows.join("\n");

describe("cifras del documento", () => {
  it("promedios derivados", () => {
    expect(monthlyAverage).toBeCloseTo(33_333.33, 2);
    expect(perClient).toBeCloseTo(3_846.15, 2);
  });
  it("retención compuesta de 52 con 95%", () => {
    expect(compound(52, 0.95, 1)).toMatchObject({ low: 49, high: 50 });
    expect(compound(52, 0.95, 1).equivalent).toBeCloseTo(49.4, 6);
    expect(compound(52, 0.95, 3).rate).toBeCloseTo(0.857, 3);
    expect(compound(52, 0.95, 3).equivalent).toBeCloseTo(44.6, 1);
    expect(compound(52, 0.95, 6).rate).toBeCloseTo(0.735, 3);
    expect(compound(52, 0.95, 6).equivalent).toBeCloseTo(38.2, 1);
  });
  it("los escenarios de CAC son 500, 1,000 y 2,000", () => expect(ASSUMED.cac.map((c) => c.cac)).toEqual([500, 1000, 2000]));
  it("hay una etiqueta por cada origen y ningún resultado de PMF", () => {
    expect(Object.keys(KIND_LABEL)).toHaveLength(10);
    PMF.forEach((p) => expect(Object.keys(p)).toEqual(["name", "formula", "target"]));
    expect(REPORTED.caveat).toMatch(/sujetos a conciliación/);
  });
});

describe("economía unitaria", () => {
  it("sin datos no inventa", () => {
    expect(cac(null, 5)).toBeNull();
    expect(cac(1000, 0)).toBeNull();
    expect(payback(500, grossProfit(null, 0.6))).toBeNull();
    expect(ltv(300, lifetime(null))).toBeNull();
    expect(lifetime(1)).toBeNull();
    expect(arr(null)).toBeNull();
  });
  it("aplica las fórmulas", () => {
    const g = grossProfit(500, 0.6);
    expect(payback(1000, g)).toBeCloseTo(3.333, 3);
    const l = ltv(g, lifetime(0.95));
    expect(l).toBeCloseTo(6000, 6);
    expect(ratio(l, 1000)).toBeCloseTo(6, 6);
    expect(arr(100)).toBe(1200);
  });
  it("las altas calculadas llegan a la meta simulando mes a mes", () => {
    const r = requiredAdds(52, 70, 0.95, 6);
    let n = 52;
    for (let i = 0; i < 6; i++) n = n * 0.95 + r.perMonth;
    expect(n).toBeCloseTo(70, 9);
    expect(r.total).toBe(Math.ceil(r.perMonth * 6));
    expect(requiredAdds(52, 30, 0.95, 6).total).toBe(0);
    expect(requiredAdds(52, 70, 1, 6).total).toBe(18);
  });
  it("concilia el desglose", () => {
    const none = { subscriptions: null, services: null, implementation: null, projects: null };
    expect(reconcile(none, 200_000).state).toBe("vacio");
    expect(reconcile({ ...none, subscriptions: 50_000 }, 200_000)).toMatchObject({ state: "parcial", gap: 150_000, recurringShare: null });
    expect(reconcile({ subscriptions: 50_000, services: 30_000, implementation: 20_000, projects: 100_000 }, 200_000)).toMatchObject({ state: "cuadra", recurringShare: 0.4 });
    expect(reconcile({ ...none, projects: 300_000 }, 200_000).state).toBe("excede");
  });
});

describe("canales", () => {
  it("vacío es Por medir, nunca cero", () => {
    expect(evidence(emptyRow())).toBe("Por medir");
    expect(channelCac(emptyRow())).toBeNull();
    expect(blended(CHANNELS.map(emptyRow))).toEqual({ cac: null, channels: 0 });
  });
  it("detecta embudos imposibles y datos parciales", () => {
    expect(evidence({ ...emptyRow(), prospects: 10 })).toBe("Datos parciales");
    expect(evidence({ ...emptyRow(), prospects: 10, meetings: 12 })).toBe("Revisar datos");
    expect(evidence({ prospects: 10, meetings: 5, pilots: 2, clients: 1, cost: 900, cycleDays: 30, revenue: 0 })).toBe("Capturado, sin auditar");
  });
  it("el combinado ignora canales incompletos", () => {
    expect(blended([{ ...emptyRow(), cost: 1000, clients: 2 }, { ...emptyRow(), cost: 3000, clients: 2 }, { ...emptyRow(), cost: 9000 }])).toEqual({ cac: 1000, channels: 2 });
  });
});

describe("cohortes", () => {
  const ok = csv(
    "a,2026-06-01,2026-06-10,activo,,Suscripción,si,si,100,150",
    "b,2026-06-01,2026-06-20,cancelado,2026-08-01,Suscripción,si,no,100,",
    '"c",2026-10-01,2026-10-31,activo,,"Proyecto, único",no,no,200,100',
  );
  it("lee la plantilla y mide", () => {
    const { clients, error } = parseClients(ok, today);
    expect(error).toBeUndefined();
    expect(clients[2].contract).toBe("Proyecto, único");
    expect(retentionAt(clients, 30, today)).toEqual({ eligible: 3, kept: 3, rate: 1 });
    expect(retentionAt(clients, 90, today)).toEqual({ eligible: 2, kept: 1, rate: 0.5 });
    expect(retentionAt(clients, 365, today).rate).toBeNull();
    const c = cohorts(clients, today);
    expect(c.map((x) => [x.month, x.size])).toEqual([["2026-06", 2], ["2026-10", 1]]);
    expect(c[0].cells).toEqual([1, 1, 0.5, 0.5, 0.5, 0.5, 0.5]);
    expect(c[1].cells).toEqual([1, 1, 1, null, null, null, null]);
    expect(revenue(clients)).toEqual({ gross: 0.5, net: 0.625, churn: 0.5 });
    expect(renewals(clients).find((r) => r.type === "Suscripción")).toMatchObject({ eligible: 2, renewed: 1, rate: 0.5 });
  });
  it("sin MRR completo no hay retención de ingresos", () => {
    expect(revenue(parseClients(csv("a,2026-06-01,2026-06-10,activo,,X,no,no,,"), today).clients)).toBeNull();
  });
  it.each([
    ["", /vacío/],
    ["id\n1", /Faltan columnas/],
    [TEMPLATE, /no tiene filas/],
    [csv("a,2026-02-30,2026-06-10,activo,,X,no,no,,"), /Fila 2: fecha_alta/],
    [csv("a,2026-06-01,2028-06-10,activo,,X,no,no,,"), /futuro/],
    [csv("a,2026-06-01,2026-06-10,cancelado,,X,no,no,,"), /necesita fecha_cancelacion/],
    [csv("a,2026-06-01,2026-06-10,activo,,X,no,si,,"), /elegible/],
    [csv("a,2026-06-01,2026-06-10,activo,,X,no,no,$5,"), /números/],
    [csv("a,2026-06-01,2026-06-10,activo,,X,no,no,,", "a,2026-06-01,2026-06-10,activo,,X,no,no,,"), /repetido/],
  ])("rechaza con explicación %#", (t, re) => expect(parseClients(t, today).error).toMatch(re));
});
