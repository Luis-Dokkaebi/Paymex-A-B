"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandWordmark } from "@/shared/ui/Brand";

export function Header() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b" style={{ background: "var(--bg)", borderColor: "var(--line)" }}>
      <div className="wrap flex min-h-[3.75rem] items-center gap-4">
        <Link href="/" className="flex min-h-[44px] items-center gap-3" aria-label="Paymex B, Risk & Treasury, inicio">
          <BrandWordmark className="h-[17px] w-auto sm:h-[20px]" />
          <span className="hidden text-sm sm:inline" style={{ color: "var(--mut)" }}>B · Risk &amp; Treasury</span>
        </Link>
        <nav aria-label="Secciones" className="ml-auto flex items-center gap-1 sm:gap-3">
          <Link href="/panel" aria-current={path === "/panel" ? "page" : undefined} className="flex min-h-[44px] items-center px-3 font-medium aria-[current]:underline aria-[current]:underline-offset-8">Panel</Link>
          <Link href="/simular" aria-current={path === "/simular" ? "page" : undefined} className="btn">Simular</Link>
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
          Este sitio simula. No emite pólizas, no vende derivados, no custodia ni transfiere fondos y no ofrece cotizaciones contractuales.
          Una protección real requiere un proveedor autorizado, un contrato y el cumplimiento de sus condiciones.
        </p>
        <p className="md:text-right">Motor de cálculo: <a className="link" href="https://paymex-a.vercel.app">Paymex A · Medallion LATAM</a></p>
      </div>
    </footer>
  );
}
