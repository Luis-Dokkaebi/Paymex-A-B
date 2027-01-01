import { readJson } from "@/lib/body";
import { review } from "@/lib/server/review";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const b = await readJson(req, 256);
  if ("error" in b) return b.error;
  const shock = (b.data as { shock?: unknown } | null)?.shock;
  if (typeof shock !== "boolean") return Response.json({ error: "Falta indicar si hay choque." }, { status: 422 });
  return Response.json(review(shock), { headers: { "Cache-Control": "no-store" } });
}
