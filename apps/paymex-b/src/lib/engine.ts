import { analyze, type Analysis } from "@/shared/quant/analysis";
import type { OperationInput } from "@/shared/quant/validate";

export type Estimate = Analysis & { source: "motor-a" | "local"; calculatedAt: string };

/**
 * Pide el análisis al motor A. Si falta configuración o falla, usa la misma biblioteca en este servidor
 * y lo declara en `source`, para que la pantalla nunca oculte de dónde salió el cálculo.
 */
export async function estimate(
  op: OperationInput,
  cfg: { url?: string; key?: string; fetcher?: typeof fetch } = {},
): Promise<Estimate> {
  if (cfg.url && cfg.key) {
    try {
      const r = await (cfg.fetcher ?? fetch)(new URL("/api/v1/analyze", cfg.url), {
        method: "POST",
        headers: { Authorization: `Bearer ${cfg.key}`, "Content-Type": "application/json" },
        body: JSON.stringify(op),
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      });
      if (r.ok) {
        const d = (await r.json()) as Estimate;
        if (d.kind === "simulacion" && Number.isFinite(d.indicative?.total)) return { ...d, source: "motor-a" };
      }
      console.warn("motor A no disponible:", r.status);
    } catch (e) {
      console.warn("motor A no disponible:", e instanceof Error ? e.name : "error");
    }
  }
  return { ...analyze(op), source: "local", calculatedAt: new Date().toISOString() };
}
