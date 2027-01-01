import { PROVIDERS } from "@/lib/providers";

export const dynamic = "force-dynamic";
export const GET = () =>
  Response.json({
    connected: PROVIDERS.length,
    providers: PROVIDERS.map((p) => ({ id: p.id, legalName: p.legalName, license: p.license })),
    contracting: PROVIDERS.length > 0,
  });
