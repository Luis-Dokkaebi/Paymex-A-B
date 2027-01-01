/** Lector del tipo de cambio FIX de Banxico (serie SF43718). Necesita BANXICO_TOKEN. */
export interface Quote {
  value: number;
  date: string;
  source: string;
}

export function parseFix(json: unknown): Quote | null {
  const s = (json as { bmx?: { series?: { datos?: { fecha?: string; dato?: string }[] }[] } })?.bmx?.series?.[0]?.datos?.at(-1);
  const value = Number(s?.dato);
  if (!s?.fecha || !Number.isFinite(value) || value <= 0) return null;
  return { value, date: s.fecha, source: "Banxico, FIX (SF43718)" };
}

export async function fetchFix(token: string): Promise<Quote | null> {
  const r = await fetch("https://www.banxico.org.mx/SieAPIRest/service/v1/series/SF43718/datos/oportuno", {
    headers: { "Bmx-Token": token, Accept: "application/json" },
    signal: AbortSignal.timeout(6000),
    next: { revalidate: 3600 },
  } as RequestInit);
  return r.ok ? parseFix(await r.json()) : null;
}
