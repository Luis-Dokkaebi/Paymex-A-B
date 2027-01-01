import { createHash, timingSafeEqual } from "node:crypto";

/** Compara en tiempo constante el encabezado Authorization con la llave esperada. Solo servidor. */
export function bearerOk(header: string | null, expected: string | undefined): boolean {
  if (!expected || !header?.startsWith("Bearer ")) return false;
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(header.slice(7)), h(expected));
}
