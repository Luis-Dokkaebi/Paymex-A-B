import { append, sha256, type AuditEntry } from "@/shared/security/audit";
import { AMBIGUITY, optimize, violations, type HedgeCosts, type MixResult, type Optimum, type Policy } from "@/shared/quant/hedge";
import type { Market } from "@/shared/quant/fx";
import { DEFAULT_SPEC } from "@/shared/quant/scenarios";
import { filterRegimes } from "@/shared/quant/volatility";
import { mxn, pct } from "@/shared/quant/format";
import { parseOperation, type OperationInput } from "@/shared/quant/validate";

export const AGENTS = [
  { id: "A1", name: "Ingesta actuarial", job: "Lee la operación y comprueba evidencia" },
  { id: "A2", name: "Detector de regímenes", job: "Estima si el mercado está estable, volátil o en estrés" },
  { id: "A3", name: "Sensor geopolítico", job: "Clasifica el evento. No genera órdenes" },
  { id: "A4", name: "Estructurador", job: "Compara instrumentos y busca la mezcla" },
  { id: "A5", name: "Ciberdefensa", job: "Revisa identidad, integridad y duplicados" },
  { id: "A6", name: "Árbitro de riesgo", job: "Valida reglas y pide aprobación humana" },
] as const;
export type AgentId = (typeof AGENTS)[number]["id"];

/** Categorías del sensor: palabras que activan la regla y cuánto endurecen el escenario. */
export const EVENT_RULES = [
  { kind: "Aranceles", re: /arancel|tarifa|tariff|t-?mec|usmca/i, volScale: 1.4 },
  { kind: "Sanciones", re: /sanci[oó]n|ofac|embargo/i, volScale: 1.6 },
  { kind: "Banco central", re: /banxico|fed\b|reserva federal|tasa de inter[eé]s|pol[ií]tica monetaria/i, volScale: 1.25 },
  { kind: "Regulación", re: /regulaci[oó]n|reforma|decreto|norma/i, volScale: 1.15 },
  { kind: "Logística", re: /puerto|huelga|frontera|bloqueo|aduana|naviera/i, volScale: 1.1 },
] as const;

export function classifyEvent(text: string) {
  const hits = EVENT_RULES.filter((r) => r.re.test(text));
  return { kinds: hits.map((h) => h.kind), volScale: hits.reduce((a, h) => Math.max(a, h.volScale), 1) };
}

export const ATTACKS = [
  { id: "beneficiario", label: "Cambiar la cuenta beneficiaria", detail: "Alguien edita la cuenta después de la aprobación." },
  { id: "duplicada", label: "Enviar la orden dos veces", detail: "Se repite una orden que ya está en la bitácora." },
  { id: "dato", label: "Manipular el precio de mercado", detail: "El tipo de cambio llega 12% lejos de la referencia." },
  { id: "credencial", label: "Usar una credencial robada", detail: "El acceso no presenta un segundo factor resistente a phishing." },
] as const;
export type AttackId = (typeof ATTACKS)[number]["id"];

export interface Order {
  operationId: string;
  beneficiary: string;
  amount: number;
  currency: string;
  marketSpot: number;
  strongMfa: boolean;
}

export const VERIFIED_BENEFICIARIES = ["CTA-DEMO-0001"];

/** Huella de los campos que no pueden cambiar entre la aprobación y la ejecución. */
export const orderDigest = (o: Order) => sha256(JSON.stringify([o.operationId, o.beneficiary, o.amount, o.currency]));

export async function inspectOrder(
  order: Order,
  ctx: { approvedDigest: string; seen: string[]; ref: number; beneficiaries: string[]; maxDeviation?: number },
): Promise<string[]> {
  const found: string[] = [];
  const digest = await orderDigest(order);
  if (digest !== ctx.approvedDigest) found.push("La orden no coincide con la huella aprobada");
  if (!ctx.beneficiaries.includes(order.beneficiary)) found.push("La cuenta beneficiaria no está en la lista verificada");
  if (ctx.seen.includes(digest)) found.push("La orden ya fue registrada");
  if (Math.abs(order.marketSpot / ctx.ref - 1) > (ctx.maxDeviation ?? 0.05)) found.push("El dato de mercado se aleja más de 5% de la referencia");
  if (!order.strongMfa) found.push("El acceso no presentó MFA resistente a phishing");
  return found;
}

export type Status = "ok" | "alerta" | "bloqueo";
export interface Step {
  agent: AgentId;
  status: Status;
  out: string;
}
/** Arista activa del hipergrafo y la regla que la encendió. */
export interface Edge {
  from: AgentId;
  to: AgentId;
  why: string;
}

export interface PipelineInput {
  op: OperationInput;
  evidence: boolean;
  event: string;
  attack: AttackId | null;
  returns: number[];
  market: Market;
  costs: HedgeCosts;
  policy: Policy;
}

export interface PipelineResult {
  steps: Step[];
  edges: Edge[];
  log: AuditEntry[];
  optimum: Optimum | null;
  decision: "rechazada" | "requiere aprobación humana";
  reasons: string[];
}

export async function runPipeline(i: PipelineInput, now: () => string = () => new Date().toISOString()): Promise<PipelineResult> {
  const steps: Step[] = [];
  const edges: Edge[] = [];
  const reasons: string[] = [];
  let log: AuditEntry[] = [];
  const say = async (agent: AgentId, status: Status, out: string) => {
    steps.push({ agent, status, out });
    log = await append(log, { actor: agent, action: status, detail: out, at: now() });
  };
  const done = (optimum: Optimum | null): PipelineResult => ({
    steps,
    edges,
    log,
    optimum,
    decision: reasons.length ? "rechazada" : "requiere aprobación humana",
    reasons,
  });

  // A1
  const parsed = parseOperation(i.op);
  if (!parsed.ok || !i.evidence) {
    const why = parsed.ok ? "Falta la factura o evidencia de la operación" : Object.values(parsed.errors).join(" ");
    await say("A1", "bloqueo", why);
    reasons.push(why);
    edges.push({ from: "A1", to: "A6", why: "Operación incompleta: pasa directo a rechazo" });
    await say("A6", "bloqueo", "Rechazada sin calcular cobertura");
    return done(null);
  }
  const op = parsed.value;
  await say("A1", "ok", `${op.side === "exportador" ? "Cobro" : "Pago"} de ${op.currency} ${op.amount.toLocaleString("es-MX")} a ${op.days} días, con evidencia`);
  edges.push({ from: "A1", to: "A2", why: "Operación válida" });

  // A2
  const probs = filterRegimes(i.returns, i.market.vol).at(-1) ?? DEFAULT_SPEC.start;
  const stressed = probs[2] > 0.3;
  await say("A2", stressed ? "alerta" : "ok", `Estable ${pct(probs[0])}, volátil ${pct(probs[1])}, estrés ${pct(probs[2])}`);
  edges.push({ from: "A2", to: "A4", why: "Entrega probabilidades de régimen" });

  // A3: solo participa si hay un evento
  let volScale = 1;
  if (i.event.trim()) {
    const c = classifyEvent(i.event);
    edges.push({ from: "A1", to: "A3", why: "Hay un evento escrito" });
    if (c.kinds.length) {
      volScale = c.volScale;
      await say("A3", "alerta", `${c.kinds.join(", ")}: escenario con volatilidad ×${volScale}. Sin orden`);
      edges.push({ from: "A3", to: "A4", why: "Endurece el escenario" });
      edges.push({ from: "A3", to: "A6", why: "Evento pendiente de validación humana" });
    } else {
      await say("A3", "ok", "El texto no coincide con ninguna categoría. Sin efecto");
    }
  }

  // A4
  const x = { side: op.side, amount: op.amount, days: op.days, ref: op.ref };
  const policy = { ...i.policy, maxCoverage: Math.min(i.policy.maxCoverage, op.coverage) };
  const optimum = optimize(x, i.market, i.costs, { ...DEFAULT_SPEC, paths: 800, start: probs, volScale }, policy, true, 0.1);
  const b = optimum.best;
  await say(
    "A4",
    "ok",
    `Forward ${pct(b.mix.forward)}, opción ${pct(b.mix.opcion)}, futuros ${pct(b.mix.futuro)}. Costo ${mxn(b.cost)}`,
  );
  edges.push({ from: "A4", to: "A5", why: "Propuesta lista para revisión" });

  // A5
  const good: Order = {
    operationId: "OP-DEMO-1",
    beneficiary: VERIFIED_BENEFICIARIES[0],
    amount: op.amount,
    currency: op.currency,
    marketSpot: op.ref,
    strongMfa: true,
  };
  const approvedDigest = await orderDigest(good);
  const order: Order = {
    ...good,
    ...(i.attack === "beneficiario" && { beneficiary: "CTA-DESCONOCIDA-9" }),
    ...(i.attack === "dato" && { marketSpot: op.ref * 1.12 }),
    ...(i.attack === "credencial" && { strongMfa: false }),
  };
  const threats = await inspectOrder(order, {
    approvedDigest,
    seen: i.attack === "duplicada" ? [approvedDigest] : [],
    ref: op.ref,
    beneficiaries: VERIFIED_BENEFICIARIES,
  });
  if (threats.length) {
    await say("A5", "bloqueo", threats.join(". "));
    reasons.push(...threats);
  } else await say("A5", "ok", `Huella ${approvedDigest.slice(0, 12)} coincide. Cuenta verificada, MFA presente`);
  edges.push({ from: "A5", to: "A6", why: threats.length ? "Contención: la orden queda retenida" : "Integridad confirmada" });

  // A6
  reasons.push(...violations(b, policy));
  await say(
    "A6",
    reasons.length ? "bloqueo" : "ok",
    reasons.length ? "Rechazada. Nada se ejecuta" : "Cumple límites. Espera a una persona con permiso de aprobar",
  );
  return done(optimum);
}

export type { MixResult };
export const DISTRIBUTIONS = AMBIGUITY.map((a) => a.name);
