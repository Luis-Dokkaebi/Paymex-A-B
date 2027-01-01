"use client";

import { useCallback, useEffect, useState } from "react";
import { CHANNELS, emptyRow, FIELDS, type ChannelRow } from "./channels";
import type { Breakdown, Maybe } from "./unit";

const KEY = "paymex-c:v1";

export interface Saved {
  channels: Record<string, ChannelRow>;
  breakdown: Breakdown;
  mrr: Maybe;
}

const blank = (): Saved => ({
  channels: Object.fromEntries(CHANNELS.map((c) => [c.id, emptyRow()])),
  breakdown: { subscriptions: null, services: null, implementation: null, projects: null },
  mrr: null,
});

const num = (v: unknown): Maybe => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null);

function read(): Saved {
  const out = blank();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Saved> | null;
    if (!s) return out;
    for (const c of CHANNELS) for (const f of FIELDS) out.channels[c.id][f] = num(s.channels?.[c.id]?.[f]);
    for (const k of Object.keys(out.breakdown) as (keyof Breakdown)[]) out.breakdown[k] = num(s.breakdown?.[k]);
    out.mrr = num(s.mrr);
  } catch {
    // Dato ilegible o almacenamiento bloqueado: se empieza vacío.
  }
  return out;
}

/** Lo que captura el equipo. Vive solo en este navegador. */
export function useStore() {
  const [state, setState] = useState<Saved>(blank);
  const [persisted, setPersisted] = useState(true);
  useEffect(() => setState(read()), []);
  const save = useCallback((change: (s: Saved) => Saved) => {
    const next = change(read());
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      setPersisted(false);
    }
    setState(next);
  }, []);
  return { state, save, persisted };
}
