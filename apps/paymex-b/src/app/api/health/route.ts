import { PROVIDERS } from "@/lib/providers";

export const dynamic = "force-dynamic";
export const GET = () =>
  Response.json({
    status: "ok",
    mode: "simulacion",
    engineConfigured: Boolean(process.env.ENGINE_URL && process.env.ENGINE_API_KEY),
    contactConfigured: Boolean(process.env.CONTACT_WEBHOOK_URL),
    providers: PROVIDERS.length,
    time: new Date().toISOString(),
  });
