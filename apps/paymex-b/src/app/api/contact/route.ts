import { readJson } from "@/lib/body";
import { parseContact } from "@/lib/contact";
import { parseOperation } from "@/shared/quant/validate";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const b = await readJson(req);
  if ("error" in b) return b.error;
  const body = (b.data ?? {}) as { contact?: unknown; operation?: unknown };
  const c = parseContact(body.contact);
  if (!c.ok) return Response.json({ error: "Datos no válidos.", fields: c.errors }, { status: 422 });
  const o = parseOperation(body.operation);
  if (!o.ok) return Response.json({ error: "Operación no válida.", fields: o.errors }, { status: 422 });
  const url = process.env.CONTACT_WEBHOOK_URL;
  if (!url) return Response.json({ sent: false, reason: "El envío no está activado en este sitio." }, { status: 503 });
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "solicitud_contacto", contact: c.value, operation: o.value, receivedAt: new Date().toISOString() }),
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) throw new Error(String(r.status));
    return Response.json({ sent: true });
  } catch {
    return Response.json({ sent: false, reason: "El destino no confirmó la recepción." }, { status: 502 });
  }
}
