"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { KIND_LABEL, type Kind } from "@/lib/metrics";

export function Origin({ kind }: { kind: Kind }) {
  return <span className="origin" data-kind={kind}><i aria-hidden="true" />{KIND_LABEL[kind]}</span>;
}

/** Definición o fórmula. Abre al apuntar, enfocar o tocar; cierra con Escape. */
export function Info({ about, children }: { about: string; children: ReactNode }) {
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const [at, setAt] = useState<{ left: number; top?: number; bottom?: number } | null>(null);
  const open = useCallback(() => {
    const r = btn.current!.getBoundingClientRect();
    const w = Math.min(304, innerWidth - 32);
    const left = Math.max(16, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 16));
    setAt(r.top > innerHeight / 2 ? { left, bottom: innerHeight - r.top + 6 } : { left, top: r.bottom + 6 });
  }, []);
  const shown = at !== null;
  useEffect(() => {
    if (!shown) return;
    const close = () => setAt(null);
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    const out = (e: PointerEvent) => !btn.current?.contains(e.target as Node) && close();
    addEventListener("scroll", open, { passive: true, capture: true });
    addEventListener("keydown", key);
    addEventListener("pointerdown", out);
    return () => {
      removeEventListener("scroll", open, { capture: true });
      removeEventListener("keydown", key);
      removeEventListener("pointerdown", out);
    };
  }, [shown, open]);
  return (
    <>
      <button
        ref={btn} type="button" className="info" aria-label={`Qué es ${about}`} aria-expanded={shown} aria-describedby={shown ? id : undefined}
        onPointerEnter={(e) => e.pointerType === "mouse" && open()} onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}
        onFocus={open} onBlur={() => setAt(null)} onClick={open}
      />
      {at && <span role="tooltip" id={id} className="tip" style={at}>{children}</span>}
    </>
  );
}
