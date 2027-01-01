"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandWordmark } from "@/shared/ui/Brand";

const NAV = [["/", "Tracción"], ["/canales", "Canales y CAC"], ["/retencion", "Retención"]] as const;

export function Header() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b" style={{ background: "var(--bg)", borderColor: "var(--line)" }}>
      <div className="wrap flex flex-wrap items-center gap-x-6 sm:min-h-[3.75rem]">
        <Link href="/" className="flex min-h-[44px] items-center gap-3" aria-label="Pay Mex Safe, roadmap de crecimiento, inicio">
          <BrandWordmark className="h-[17px] w-auto sm:h-[20px]" />
          <span className="text-sm" style={{ color: "var(--mut)" }}>Safe<span className="hidden md:inline"> · Roadmap de crecimiento</span></span>
        </Link>
        <nav aria-label="Secciones" className="-mx-3 flex w-full items-center sm:mx-0 sm:ml-auto sm:w-auto">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className="flex min-h-[44px] items-center px-3 font-medium whitespace-nowrap aria-[current]:underline aria-[current]:decoration-2 aria-[current]:underline-offset-8">{label}</Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t py-10 text-sm" style={{ borderColor: "var(--line)", color: "var(--mut)" }}>
      <div className="wrap grid gap-6 md:grid-cols-[2fr_1fr]">
        <p className="max-w-[70ch]">
          Los datos reportados vienen del fundador y no han sido auditados. Los escenarios y objetivos son supuestos de gestión, no resultados ni promesas.
          Lo que captures se queda en tu navegador.
        </p>
        <ul className="grid gap-1 md:justify-items-end">
          <li><a className="link" href="https://paymex-safe.vercel.app">Producto: Pay Mex Safe</a></li>
          <li><a className="link" href="https://paymex-a.vercel.app">Paymex A · Medallion LATAM</a></li>
          <li><a className="link" href="https://paymex-b.vercel.app">Paymex B · Risk &amp; Treasury</a></li>
        </ul>
      </div>
    </footer>
  );
}
