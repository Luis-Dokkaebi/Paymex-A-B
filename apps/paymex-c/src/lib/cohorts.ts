import type { Maybe } from "./unit";

export interface Client {
  id: string;
  signup: string;
  firstPay: string;
  active: boolean;
  cancelled: string | null;
  contract: string;
  eligible: boolean;
  renewed: boolean;
  mrrStart: Maybe;
  mrrNow: Maybe;
}

export const COLUMNS = ["id", "fecha_alta", "fecha_primer_pago", "estado", "fecha_cancelacion", "tipo_contrato", "elegible_renovacion", "renovo", "mrr_inicial", "mrr_actual"] as const;
export const TEMPLATE = COLUMNS.join(",") + "\n";

const DAY = 86_400_000;
const ts = (d: string) => Date.parse(d + "T00:00:00Z");
const isDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(ts(d)) && new Date(ts(d)).toISOString().slice(0, 10) === d;

/** Separa una línea CSV respetando comillas. */
function cells(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (q && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else q = !q;
    } else if (c === "," && !q) {
      out.push(cur.trim());
      cur = "";
    } else cur += c;
  }
  return [...out, cur.trim()];
}

/** Lee la plantilla. Ante el primer error explica la fila y no carga nada. */
export function parseClients(text: string, today: string): { clients: Client[]; error?: string } {
  const fail = (error: string) => ({ clients: [], error });
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return fail("El archivo está vacío.");
  const head = cells(lines[0]).map((h) => h.toLowerCase());
  const missing = COLUMNS.filter((c) => !head.includes(c));
  if (missing.length) return fail(`Faltan columnas: ${missing.join(", ")}.`);
  if (lines.length < 2) return fail("La plantilla no tiene filas todavía.");
  if (lines.length > 5001) return fail("El archivo tiene más de 5,000 filas.");
  const seen = new Set<string>();
  const clients: Client[] = [];
  for (let i = 1; i < lines.length; i++) {
    const row = cells(lines[i]);
    const g = (c: (typeof COLUMNS)[number]) => row[head.indexOf(c)] ?? "";
    const at = `Fila ${i + 1}: `;
    const id = g("id");
    if (!id) return fail(at + "falta el id.");
    if (seen.has(id)) return fail(at + `el id ${id} está repetido.`);
    seen.add(id);
    for (const c of ["fecha_alta", "fecha_primer_pago"] as const) {
      if (!isDate(g(c))) return fail(at + `${c} debe verse como 2026-07-15.`);
      if (g(c) > today) return fail(at + `${c} está en el futuro.`);
    }
    const state = g("estado").toLowerCase();
    if (state !== "activo" && state !== "cancelado") return fail(at + "estado debe ser activo o cancelado.");
    const end = g("fecha_cancelacion");
    if (state === "cancelado" && !isDate(end)) return fail(at + "un cliente cancelado necesita fecha_cancelacion.");
    if (state === "activo" && end) return fail(at + "un cliente activo no lleva fecha_cancelacion.");
    if (end && (end < g("fecha_primer_pago") || end > today)) return fail(at + "fecha_cancelacion debe estar entre el primer pago y hoy.");
    const yes = (c: "elegible_renovacion" | "renovo") => /^(s[ií]|true|1)$/i.test(g(c));
    if (yes("renovo") && !yes("elegible_renovacion")) return fail(at + "no puede renovar si no era elegible.");
    const num = (c: "mrr_inicial" | "mrr_actual"): Maybe | undefined => {
      if (!g(c)) return null;
      const n = Number(g(c));
      return Number.isFinite(n) && n >= 0 ? n : undefined;
    };
    const [a, b] = [num("mrr_inicial"), num("mrr_actual")];
    if (a === undefined || b === undefined) return fail(at + "mrr_inicial y mrr_actual deben ser números sin símbolo ni comas.");
    clients.push({ id, signup: g("fecha_alta"), firstPay: g("fecha_primer_pago"), active: state === "activo", cancelled: end || null, contract: g("tipo_contrato") || "Sin tipo", eligible: yes("elegible_renovacion"), renewed: yes("renovo"), mrrStart: a, mrrNow: b });
  }
  return { clients };
}

/** Retención a N días: solo cuenta clientes cuyo primer pago ya cumplió N días. */
export function retentionAt(clients: Client[], days: number, today: string) {
  const old = clients.filter((c) => (ts(today) - ts(c.firstPay)) / DAY >= days);
  const kept = old.filter((c) => !c.cancelled || (ts(c.cancelled) - ts(c.firstPay)) / DAY >= days);
  return { eligible: old.length, kept: kept.length, rate: old.length ? kept.length / old.length : null };
}

const addMonths = (d: string, n: number) => {
  const [y, m, day] = d.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(day, last))).toISOString().slice(0, 10);
};

export interface Cohort {
  month: string;
  size: number;
  /** Retención en el mes k. null si a algún cliente de la cohorte aún no le toca ese mes. */
  cells: (number | null)[];
}

export function cohorts(clients: Client[], today: string, width = 7): Cohort[] {
  const by = new Map<string, Client[]>();
  for (const c of clients) by.set(c.firstPay.slice(0, 7), [...(by.get(c.firstPay.slice(0, 7)) ?? []), c]);
  return [...by.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, l]) => ({
    month,
    size: l.length,
    cells: Array.from({ length: width }, (_, k) => {
      const due = l.map((c) => addMonths(c.firstPay, k));
      if (due.some((d) => d > today)) return null;
      return l.filter((c, i) => !c.cancelled || c.cancelled > due[i]).length / l.length;
    }),
  }));
}

/** Retención de ingresos desde el MRR inicial. Solo con MRR completo en todos los clientes. */
export function revenue(clients: Client[]) {
  const ok = clients.length > 0 && clients.every((c) => c.mrrStart !== null && (c.active ? c.mrrNow !== null : true));
  const start = clients.reduce((a, c) => a + (c.mrrStart ?? 0), 0);
  if (!ok || start <= 0) return null;
  const now = (c: Client) => (c.active ? c.mrrNow! : 0);
  const gross = clients.reduce((a, c) => a + Math.min(c.mrrStart!, now(c)), 0) / start;
  const net = clients.reduce((a, c) => a + now(c), 0) / start;
  return { gross, net, churn: 1 - gross };
}

export function renewals(clients: Client[]) {
  const types = [...new Set(clients.map((c) => c.contract))].sort();
  return types.map((type) => {
    const e = clients.filter((c) => c.contract === type && c.eligible);
    return { type, eligible: e.length, renewed: e.filter((c) => c.renewed).length, rate: e.length ? e.filter((c) => c.renewed).length / e.length : null };
  });
}
