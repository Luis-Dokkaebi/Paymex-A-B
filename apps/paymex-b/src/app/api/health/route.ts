import { estimate } from "@/lib/engine";
import { PROVIDERS } from "@/lib/providers";

export const dynamic = "force-dynamic";

/** Con `?motor=1` hace una consulta real al motor A y dice quién respondió. */
export async function GET(req: Request) {
  const probe = new URL(req.url).searchParams.get("motor") === "1";
  const engine = probe
    ? (await estimate(
        { side: "exportador", currency: "USD", amount: 1_000_000, days: 30, ref: 19.6, coverage: 0.5, deductible: 0 },
        { url: process.env.ENGINE_URL, key: process.env.ENGINE_API_KEY },
      )).source
    : undefined;
  return Response.json({
    status: "ok",
    mode: "simulacion",
    engineConfigured: Boolean(process.env.ENGINE_URL && process.env.ENGINE_API_KEY),
    ...(engine && { engine }),
    contactConfigured: Boolean(process.env.CONTACT_WEBHOOK_URL),
    providers: PROVIDERS.length,
    time: new Date().toISOString(),
  });
}
