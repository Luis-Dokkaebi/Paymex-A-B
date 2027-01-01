"use client";

import { useCallback, useEffect, useState } from "react";
import { append, type AuditEntry } from "@/shared/security/audit";
import { demoRecords, isoDay, type OpRecord } from "./records";

const KEY = "paymex-b:v1";

interface Saved {
  records: OpRecord[];
  log: AuditEntry[];
}

function read(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
    if (s && Array.isArray(s.records) && Array.isArray(s.log)) return s;
  } catch {
    // Dato ilegible o almacenamiento bloqueado: se empieza de cero.
  }
  return { records: demoRecords(isoDay(new Date())), log: [] };
}

/** Operaciones y bitácora, guardadas solo en este navegador. */
export function useStore() {
  const [state, setState] = useState<Saved | null>(null);
  const [persisted, setPersisted] = useState(true);
  useEffect(() => setState(read()), []);
  const commit = useCallback(async (actor: string, action: string, detail: string, change: (r: OpRecord[]) => OpRecord[]) => {
    const cur = read();
    const next = { records: change(cur.records), log: await append(cur.log, { actor, action, detail }) };
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      setPersisted(false);
    }
    setState(next);
  }, []);
  const reset = useCallback(() => {
    try {
      localStorage.removeItem(KEY);
    } catch {
      setPersisted(false);
    }
    setState(read());
  }, []);
  return { state, commit, reset, persisted };
}
