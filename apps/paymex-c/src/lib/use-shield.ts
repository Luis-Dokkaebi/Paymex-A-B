"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { append, type AuditEntry } from "@/shared/security/audit";
import type { ExposureRecord } from "./exposures";
import type { ShieldInput, ShieldResult } from "./shield";

const KEY = "paymex-c:shield:v1";

interface Saved {
  records: ExposureRecord[];
  log: AuditEntry[];
}

function read(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
    if (s && Array.isArray(s.records) && Array.isArray(s.log)) return s;
  } catch {
    // Dato ilegible o almacenamiento bloqueado: se empieza vacío.
  }
  return { records: [], log: [] };
}

/** Exposiciones y bitácora encadenada, solo en este navegador. */
export function useExposures() {
  const [state, setState] = useState<Saved>({ records: [], log: [] });
  const [persisted, setPersisted] = useState(true);
  useEffect(() => setState(read()), []);
  const commit = useCallback(async (action: string, detail: string, change: (r: ExposureRecord[]) => ExposureRecord[] = (r) => r) => {
    const cur = read();
    const next = { records: change(cur.records), log: await append(cur.log, { actor: "Usuario", action, detail }) };
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      setPersisted(false);
    }
    setState(next);
  }, []);
  return { ...state, commit, persisted };
}

export async function analyzeRemote(input: ShieldInput, signal?: AbortSignal): Promise<ShieldResult> {
  const r = await fetch("/api/analisis", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input), signal });
  if (!r.ok) throw new Error(String(r.status));
  return (await r.json()) as ShieldResult;
}

/** Análisis en servidor. Conserva el último resultado mientras llega el siguiente. */
export function useAnalysis(input: ShieldInput | null) {
  const [result, setResult] = useState<ShieldResult | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const first = useRef(true);
  const key = input ? JSON.stringify(input) : "";
  useEffect(() => {
    if (!key) return;
    const c = new AbortController();
    setBusy(true);
    const t = setTimeout(() => {
      analyzeRemote(JSON.parse(key) as ShieldInput, c.signal)
        .then((r) => { setResult(r); setFailed(false); setBusy(false); })
        .catch(() => { if (!c.signal.aborted) { setFailed(true); setBusy(false); } });
    }, first.current ? 0 : 300);
    first.current = false;
    return () => { clearTimeout(t); c.abort(); };
  }, [key, attempt]);
  return { result, failed, busy, retry: () => setAttempt((a) => a + 1) };
}
