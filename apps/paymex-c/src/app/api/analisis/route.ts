import { readJson } from "@/lib/body";
import { shield } from "@/lib/server/shield";
import { parseShield } from "@/lib/shield";

export const runtime = "nodejs";

/** Calcula y responde. No guarda ni registra la operación. */
export async function POST(req: Request) {
  const b = await readJson(req, 4096);
  if ("error" in b) return b.error;
  const p = parseShield(b.data);
  if (!p.ok) return Response.json({ error: "Datos no válidos.", fields: p.errors }, { status: 422 });
  return Response.json(shield(p.value), { headers: { "Cache-Control": "no-store" } });
}
