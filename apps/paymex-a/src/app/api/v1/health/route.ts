import { MODEL_VERSION } from "@/shared/quant/analysis";

export const dynamic = "force-dynamic";
export const GET = () =>
  Response.json({ status: "ok", model: MODEL_VERSION, mode: "simulacion", authConfigured: Boolean(process.env.ENGINE_API_KEY), time: new Date().toISOString() });
