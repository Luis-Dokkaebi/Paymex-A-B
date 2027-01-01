import { analyze } from "@/shared/quant/analysis";
import { parseOperation } from "@/shared/quant/validate";
import { bearerOk } from "@/shared/security/bearer";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const key = process.env.ENGINE_API_KEY;
  if (!key) return Response.json({ error: "La API no tiene llave configurada." }, { status: 503 });
  if (!bearerOk(req.headers.get("authorization"), key)) return Response.json({ error: "Llave ausente o incorrecta." }, { status: 401 });
  const text = await req.text();
  if (text.length > 4096) return Response.json({ error: "Solicitud demasiado grande." }, { status: 413 });
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return Response.json({ error: "El cuerpo no es JSON válido." }, { status: 400 });
  }
  const p = parseOperation(raw);
  if (!p.ok) return Response.json({ error: "Datos no válidos.", fields: p.errors }, { status: 422 });
  return Response.json({ ...analyze(p.value), calculatedAt: new Date().toISOString() }, { headers: { "Cache-Control": "no-store" } });
}
