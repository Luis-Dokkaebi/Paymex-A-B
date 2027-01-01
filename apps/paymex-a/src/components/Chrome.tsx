"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandWordmark } from "@/shared/ui/Brand";

const NAV = [
  ["/", "Cobertura"],
  ["/agentes", "Agentes"],
  ["/cartera", "Cartera"],
  ["/modelos", "Modelos"],
  ["/metodo", "Método y API"],
] as const;

export function Header() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b" style={{ background: "var(--bg)", borderColor: "var(--line)" }}>
      <div className="wrap flex flex-wrap items-center gap-x-8">
        <Link href="/" className="flex min-h-[3.25rem] items-center gap-3" aria-label="Paymex A, Medallion LATAM Engine, inicio">
          <BrandWordmark className="h-[18px] w-auto" />
          <span className="text-sm" style={{ color: "var(--mut)" }}>A · Medallion LATAM Engine</span>
        </Link>
        <nav aria-label="Secciones" className="scroll-x -mx-5 flex max-w-[100vw] px-5 lg:mx-0 lg:ml-auto lg:px-0">
          {NAV.map(([href, label]) => {
            const on = path === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={on ? "page" : undefined}
                className="flex min-h-[2.75rem] items-center whitespace-nowrap border-b-2 px-3 text-[0.9375rem] lg:min-h-[3.25rem]"
                style={{ borderColor: on ? "var(--act)" : "transparent", color: on ? "var(--ink)" : "var(--mut)" }}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t py-10 text-sm" style={{ borderColor: "var(--line)", color: "var(--mut)" }}>
      <div className="wrap grid gap-6 md:grid-cols-[2fr_1fr]">
        <p className="max-w-[68ch]">
          Simulación con supuestos editables. No es una cotización, una recomendación de inversión ni una orden. El motor no custodia
          fondos ni ejecuta operaciones. La protección real depende del contrato, la contraparte, el colateral, la liquidez y los costos.
        </p>
        <p className="md:text-right">
          Sitio comercial: <a className="link" href="https://paymex-b.vercel.app">Paymex B · Risk &amp; Treasury</a>
        </p>
      </div>
    </footer>
  );
}
