"use client";

import { createElement, useEffect, useRef, useState } from "react";

/** Datos de una venture con la misma forma que usa la fuente canónica. */
export type VentureData = { id: string } & Record<string, unknown>;

/**
 * Monta el componente compartido venture-n4 cuando el visitante se acerca a la sección.
 * public/n4/venture-n4.js es copia exacta de Luis-Dokkaebi/Pay-Mex-deep-supplier y no se edita:
 * la venture de este sitio se registra en tiempo de ejecución sobre VentureN4Core.V.
 */
export function VentureN4({ data }: { data: VentureData }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"espera" | "listo" | "error">("espera");
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const o = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        o.disconnect();
        const register = () => {
          const core = (globalThis as { VentureN4Core?: { V: VentureData[] } }).VentureN4Core;
          if (!core) return setState("error");
          if (!core.V.some((v) => v.id === data.id)) core.V.push(data);
          setState("listo");
        };
        if (customElements.get("venture-n4")) return register();
        const s = document.createElement("script");
        s.src = "/n4/venture-n4.js";
        s.onload = register;
        s.onerror = () => setState("error");
        document.head.append(s);
      },
      { rootMargin: "600px" },
    );
    o.observe(el);
    return () => o.disconnect();
  }, [data]);
  return (
    <div ref={ref} style={{ background: "#07080d", minHeight: "100svh" }}>
      {state === "listo" && createElement("venture-n4", { venture: data.id, style: { display: "block" } })}
      {state === "error" && <p style={{ color: "#eceaf4", padding: "2rem" }}>No se pudo cargar el mapa de la venture. Recarga la página.</p>}
    </div>
  );
}
