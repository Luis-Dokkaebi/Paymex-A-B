import { describe, expect, it } from "vitest";
import { append, firstBroken, type AuditEntry } from "@/shared/security/audit";
import { can, MATRIX, ROLES } from "@/shared/security/permissions";
import { bearerOk } from "@/shared/security/bearer";
import { ATTACKS, classifyEvent, runPipeline, type PipelineInput } from "@a/lib/agents";
import { clientResponse, equilibrium } from "@a/lib/stackelberg";
import { parseFix } from "@a/lib/banxico";
import { DEMO_MARKET } from "@/shared/quant/fx";
import { DEFAULT_POLICY, DEMO_COSTS } from "@/shared/quant/hedge";
import { returnsOf, syntheticSeries } from "@/shared/quant/volatility";

describe("bitácora", () => {
  it("detecta un registro alterado o borrado", async () => {
    let log: AuditEntry[] = [];
    for (const a of ["uno", "dos", "tres"]) log = await append(log, { actor: "x", action: a, detail: "" });
    expect(await firstBroken(log)).toBeNull();
    expect(await firstBroken(log.map((e, i) => (i === 1 ? { ...e, detail: "cambiado" } : e)))).toBe(2);
    expect(await firstBroken([log[0], log[2]])).toBe(3);
  });
});

describe("permisos y llaves", () => {
  it("quien analiza no aprueba y quien audita solo lee", () => {
    for (const r of ROLES) expect(can(r, "analizar") && can(r, "aprobar")).toBe(false);
    expect(MATRIX.Auditor).toEqual(["ver_bitacora"]);
  });
  it("sin llave configurada nadie pasa", () => {
    expect(bearerOk("Bearer ", "")).toBe(false);
    expect(bearerOk("Bearer undefined", undefined)).toBe(false);
    expect(bearerOk("Bearer abc", "abd")).toBe(false);
    expect(bearerOk("Bearer abc", "abc")).toBe(true);
    expect(bearerOk(null, "abc")).toBe(false);
  });
});

describe("agentes", () => {
  const base: PipelineInput = {
    op: { side: "exportador", currency: "USD", amount: 1e6, days: 60, ref: 19.6, coverage: 0.8 },
    evidence: true,
    event: "",
    attack: null,
    returns: returnsOf(syntheticSeries(300, 19.6, 0.12, 5).prices),
    market: DEMO_MARKET,
    costs: DEMO_COSTS,
    policy: DEFAULT_POLICY,
  };
  it("nunca ejecuta: lo mejor que logra es pedir aprobación humana", async () => {
    const r = await runPipeline(base);
    expect(r.decision).toBe("requiere aprobación humana");
    expect(r.optimum!.best.coverage).toBeLessThanOrEqual(0.8 + 1e-9);
    expect(r.edges.some((e) => e.from === "A3" || e.to === "A3")).toBe(false);
    expect(await firstBroken(r.log)).toBeNull();
  });
  it("un evento enciende a A3 pero no habilita una orden", async () => {
    const r = await runPipeline({ ...base, event: "Nuevo arancel al acero" });
    expect(r.edges.some((e) => e.from === "A3" && e.to === "A4")).toBe(true);
    expect(r.decision).toBe("requiere aprobación humana");
  });
  it.each(ATTACKS.map((a) => a.id))("bloquea el ataque: %s", async (attack) => {
    const r = await runPipeline({ ...base, attack });
    expect(r.decision).toBe("rechazada");
    expect(r.steps.find((s) => s.agent === "A5")!.status).toBe("bloqueo");
  });
  it("sin evidencia no calcula cobertura", async () => {
    const r = await runPipeline({ ...base, evidence: false });
    expect(r.optimum).toBeNull();
    expect(r.decision).toBe("rechazada");
  });
  it("clasifica eventos", () => {
    expect(classifyEvent("Huelga en el puerto de Manzanillo").kinds).toEqual(["Logística"]);
    expect(classifyEvent("Buen clima").volScale).toBe(1);
  });
});

describe("Stackelberg y Banxico", () => {
  it("el recargo de equilibrio maximiza la utilidad del líder", () => {
    const g = { tailRisk: 0.08, lambda: 1, cost: 0.01 };
    const eq = equilibrium(g);
    for (let m = 0; m <= eq.cap; m += 0.001) expect((m - g.cost) * clientResponse(g, m)).toBeLessThanOrEqual(eq.profit + 1e-12);
    expect(equilibrium({ ...g, cost: 1 }).coverage).toBe(0);
  });
  it("lee el FIX o devuelve nulo", () => {
    expect(parseFix({ bmx: { series: [{ datos: [{ fecha: "01/01/2027", dato: "18.1234" }] }] } })).toMatchObject({ value: 18.1234 });
    expect(parseFix({ bmx: { series: [{ datos: [{ fecha: "x", dato: "N/E" }] }] } })).toBeNull();
    expect(parseFix({})).toBeNull();
  });
});
