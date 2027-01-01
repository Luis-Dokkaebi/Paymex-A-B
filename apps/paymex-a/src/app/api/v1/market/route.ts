import { fetchFix } from "@/lib/banxico";

export const dynamic = "force-dynamic";

export async function GET() {
  const token = process.env.BANXICO_TOKEN;
  if (!token) return Response.json({ available: false, reason: "BANXICO_TOKEN no está configurado. El simulador usa supuestos editables." });
  const q = await fetchFix(token).catch(() => null);
  return q
    ? Response.json({ available: true, ...q, retrievedAt: new Date().toISOString() })
    : Response.json({ available: false, reason: "Banxico no respondió con un dato válido." }, { status: 502 });
}
