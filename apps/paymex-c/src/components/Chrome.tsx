"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandWordmark } from "@/shared/ui/Brand";

const NAV = [["/fx-shield", "FX Shield"], ["/modelo", "Modelo"], ["/traccion", "Tracción"], ["/canales", "Canales"], ["/retencion", "Retención"]] as const;

export function Header() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b" style={{ background: "var(--bg)", borderColor: "var(--line)" }}>
      <div className="wrap flex flex-wrap items-center gap-x-6 md:min-h-[3.75rem]">
        <Link href="/" className="flex min-h-[44px] items-center gap-3" aria-label="Pay Mex Safe, inicio">
          <BrandWordmark className="h-[17px] w-auto sm:h-[20px]" />
          <span className="text-sm" style={{ color: "var(--mut)" }}>Safe</span>
        </Link>
        <nav aria-label="Secciones" className="-mx-1.5 flex w-[calc(100%+0.75rem)] items-center justify-between md:mx-0 md:ml-auto md:w-auto md:gap-2">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className="flex min-h-[44px] items-center px-1.5 text-[0.9375rem] font-medium whitespace-nowrap md:px-3 md:text-base aria-[current]:underline aria-[current]:decoration-2 aria-[current]:underline-offset-8">{label}</Link>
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
          Pay Mex analiza, compara y coordina. No es banco, aseguradora, casa de bolsa ni custodio, y no mueve ni garantiza fondos.
          Hoy no hay proveedores conectados: todo resultado es simulación. Los datos de tracción los reporta el fundador y no están auditados.
          Cualquier producto financiero requiere revisión legal por jurisdicción antes de ofrecerse.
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
