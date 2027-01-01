/** Bitácora encadenada: cada registro incluye el hash del anterior. Cambiar uno rompe los siguientes. */
export interface AuditEntry {
  n: number;
  at: string;
  actor: string;
  action: string;
  detail: string;
  prev: string;
  hash: string;
}

export const GENESIS = "0".repeat(64);

export async function sha256(text: string): Promise<string> {
  const d = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const body = (e: Omit<AuditEntry, "hash">) => JSON.stringify([e.n, e.at, e.actor, e.action, e.detail, e.prev]);

export async function append(
  log: AuditEntry[],
  e: { actor: string; action: string; detail: string; at?: string },
): Promise<AuditEntry[]> {
  const base = {
    n: log.length + 1,
    at: e.at ?? new Date().toISOString(),
    actor: e.actor,
    action: e.action,
    detail: e.detail,
    prev: log.length ? log[log.length - 1].hash : GENESIS,
  };
  return [...log, { ...base, hash: await sha256(body(base)) }];
}

/** Devuelve el número del primer registro alterado, o null si la cadena está íntegra. */
export async function firstBroken(log: AuditEntry[]): Promise<number | null> {
  let prev = GENESIS;
  for (const [i, e] of log.entries()) {
    if (e.n !== i + 1 || e.prev !== prev || (await sha256(body(e))) !== e.hash) return e.n;
    prev = e.hash;
  }
  return null;
}
