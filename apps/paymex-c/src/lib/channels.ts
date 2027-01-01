import { cac, type Maybe } from "./unit";

export const FIELDS = ["prospects", "meetings", "pilots", "clients", "cost", "cycleDays", "revenue"] as const;
export type Field = (typeof FIELDS)[number];
export type ChannelRow = Record<Field, Maybe>;

export const CHANNELS: { id: string; name: string; test: string }[] = [
  { id: "directa", name: "Venta directa a importadores y exportadores", test: "Hipótesis: 15%–25% de propuestas se vuelven cliente." },
  { id: "referencias", name: "Referencias de clientes actuales", test: "Explorar si aportan 15%–25% de clientes nuevos." },
  { id: "despachos", name: "Despachos contables, comercio exterior y logística", test: "Activar 2 o 3 alianzas productivas en 6 meses." },
  { id: "camaras", name: "Cámaras y asociaciones empresariales", test: "Contar reuniones calificadas, no asistentes." },
  { id: "financieros", name: "Proveedores financieros y aliados de cobertura", test: "Contar clientes que pagan, no convenios firmados." },
  { id: "integradores", name: "Integradores y socios tecnológicos", test: "Medir pilotos que nacen de cada integración." },
  { id: "contenido", name: "Contenido y demostraciones", test: "Medir solicitudes calificadas y pilotos, no visitas." },
];

export const emptyRow = (): ChannelRow => ({ prospects: null, meetings: null, pilots: null, clients: null, cost: null, cycleDays: null, revenue: null });

export type Evidence = "Por medir" | "Datos parciales" | "Revisar datos" | "Capturado, sin auditar";

/** Estado derivado de lo capturado. Nunca concluye que un canal funciona. */
export function evidence(r: ChannelRow): Evidence {
  const v = FIELDS.map((f) => r[f]);
  if (v.every((x) => x === null)) return "Por medir";
  const falls = (a: Maybe, b: Maybe) => a !== null && b !== null && b > a;
  if (falls(r.prospects, r.meetings) || falls(r.meetings, r.pilots) || falls(r.prospects, r.pilots) || falls(r.prospects, r.clients)) return "Revisar datos";
  return v.some((x) => x === null) ? "Datos parciales" : "Capturado, sin auditar";
}

export const channelCac = (r: ChannelRow): Maybe => cac(r.cost, r.clients);

/** CAC combinado: suma solo canales con costo y clientes, para no mezclar bases incompletas. */
export function blended(rows: ChannelRow[]) {
  const ok = rows.filter((r) => r.cost !== null && r.clients !== null);
  if (!ok.length) return { cac: null, channels: 0 };
  return { cac: cac(ok.reduce((a, r) => a + r.cost!, 0), ok.reduce((a, r) => a + r.clients!, 0)), channels: ok.length };
}
