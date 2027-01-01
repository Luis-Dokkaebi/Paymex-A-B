"use client";

import dynamic from "next/dynamic";

/** El flujo depende de la fecha local y del almacenamiento del navegador: solo se dibuja ahí. */
export const Client = dynamic(() => import("./Flow").then((m) => m.Flow), { ssr: false, loading: () => <p className="wrap my-16" style={{ color: "var(--mut)" }}>Cargando el flujo…</p> });
