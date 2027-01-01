import { readJson } from "@/lib/body";
import { estimate } from "@/lib/engine";
import { parseOperation } from "@/shared/quant/validate";

export const runtime = "nodejs";

/** Estimación simulada. Nunca es una cotización contractual. */
export async function POST(req: Request) {
  const b = await readJson(req);
  if ("error" in b) return b.error;
  const p = parseOperation(b.data);
  if (!p.ok) return Response.json({ error: "Datos no válidos.", fields: p.errors }, { status: 422 });
  const r = await estimate(p.value, { url: process.env.ENGINE_URL, key: process.env.ENGINE_API_KEY });
  return Response.json(r, { headers: { "Cache-Control": "no-store" } });
}
