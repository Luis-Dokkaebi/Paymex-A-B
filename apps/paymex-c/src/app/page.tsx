import Link from "next/link";
import { Revenue } from "@/components/Revenue";
import { Info, Origin } from "@/components/Source";
import { MILESTONES, monthlyAverage, perClient, REPORTED, type Kind } from "@/lib/metrics";
import { fmt } from "@/shared/quant/format";

const updated = new Intl.DateTimeFormat("es-MX", { dateStyle: "long", timeZone: "UTC" }).format(new Date(REPORTED.updatedAt));

const GAPS: { name: string; kind: Kind; state: string; need: string; href: string }[] = [
  { name: "CAC histórico", kind: "medir", state: "No calculado", need: "Falta el desglose de costes de adquisición.", href: "/canales#cac" },
  { name: "Retención histórica", kind: "medir", state: "Por medir con cohortes", need: "Faltan fechas de primer pago y cancelación.", href: "/retencion#cohortes" },
  { name: "ARR recurrente", kind: "medir", state: "Por conciliar y verificar", need: "Falta separar suscripciones de proyectos.", href: "#arr" },
  { name: "Product-market fit", kind: "validacion", state: "Hipótesis abierta", need: "Falta uso repetido, renovación y referencias.", href: "/retencion#pmf" },
  { name: "Product-channel fit", kind: "validacion", state: "Hipótesis abierta", need: "Falta saber de dónde llegó cada cliente.", href: "/canales" },
];

export default function Page() {
  return (
    <>
      <section className="wrap pt-10 lg:pt-16" aria-labelledby="titulo">
        <h1 id="titulo" className="wide max-w-[20ch] text-[clamp(2.1rem,5.4vw,4.1rem)] font-semibold leading-[1.03]">Tracción y validación comercial</h1>
        <p className="mt-5 max-w-[64ch] text-lg leading-relaxed sm:text-xl" style={{ color: "var(--mut)" }}>
          Pay Mex parte de una base comercial real reportada: 52 usuarios/clientes activos validados y USD 200,000 pagados en seis meses.
          El siguiente paso es descomponer esa tracción por tipo de ingreso, cliente, cohorte y canal para medir recurrencia, retención y economía unitaria con rigor.
        </p>

        <div className="mt-10 grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div className="src flex flex-col p-6 sm:p-8" data-kind="reportado">
            <Origin kind="reportado" />
            <dl className="mt-8 grid gap-8 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-12">
              <div className="flex flex-col-reverse justify-end">
                <dt className="mt-2 max-w-[20ch]">usuarios/clientes activos, validados manualmente</dt>
                <dd className="num text-[clamp(3.2rem,8vw,5.5rem)] leading-none">{REPORTED.clients}</dd>
              </div>
              <div className="flex flex-col-reverse justify-end">
                <dt className="mt-2">pagados en {REPORTED.months} meses</dt>
                <dd className="num text-[clamp(2.1rem,5.6vw,5.5rem)] leading-none whitespace-nowrap lg:text-[clamp(2.1rem,4.4vw,3.6rem)] lg:leading-[1.5]"><span className="text-[0.42em]">USD </span>{fmt(REPORTED.paidUsd)}</dd>
              </div>
            </dl>
            <p className="mt-8 border-t pt-4 text-sm lg:mt-auto" style={{ borderColor: "var(--line)", color: "var(--mut)" }}>{REPORTED.caveat}<br />Fuente: {REPORTED.source}. Actualizado el {updated}.</p>
          </div>

          <div className="src p-6 sm:p-8" data-kind="calculo">
            <Origin kind="calculo" />
            <dl className="mt-6 grid gap-6">
              <div>
                <dt className="flex items-center font-semibold">Promedio mensual de pagos<Info about="el promedio mensual de pagos">USD 200,000 ÷ 6 meses. Solo sería MRR si se demuestra que son ingresos recurrentes, contratados y vigentes.</Info></dt>
                <dd><span className="num text-3xl">USD {fmt(monthlyAverage, 2)}</span><br /><span style={{ color: "var(--mut)" }}>No es MRR: no se ha comprobado que se repita.</span></dd>
              </div>
              <div className="border-t pt-6" style={{ borderColor: "var(--line)" }}>
                <dt className="flex items-center font-semibold">Pago acumulado por usuario/cliente<Info about="el pago acumulado por usuario/cliente">USD 200,000 ÷ 52. Es el promedio de todo el periodo, no un precio mensual ni un coste de adquisición.</Info></dt>
                <dd><span className="num text-3xl">USD {fmt(perClient, 2)}</span><br /><span style={{ color: "var(--mut)" }}>Solo si los pagos vienen de los mismos 52.</span></dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="src mt-4 px-6 sm:px-8" data-kind="medir">
          <h2 className="pt-6 text-xl font-semibold">Lo que todavía no se sabe</h2>
          <ul className="mt-2">
            {GAPS.map((g) => (
              <li key={g.name} className="grid items-baseline gap-x-6 gap-y-1 border-t py-4 first:border-t-0 md:grid-cols-[13rem_9rem_minmax(0,1fr)_auto]" style={{ borderColor: "var(--line)" }}>
                <b className="font-semibold">{g.name}</b>
                <Origin kind={g.kind} />
                <span><span>{g.state}.</span> <span style={{ color: "var(--mut)" }}>{g.need}</span></span>
                <Link href={g.href} className="link inline-flex min-h-[32px] items-center">Cómo se mide<span className="sr-only">: {g.name}</span></Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap mt-24" aria-label="Narrativa ejecutiva">
        <blockquote className="max-w-[58ch] text-[clamp(1.25rem,2.2vw,1.6rem)] leading-[1.45]">
          <p>Pay Mex no parte de una idea sin contacto con el mercado. Existe una base reportada de 52 usuarios/clientes activos validados manualmente y USD 200,000 pagados durante seis meses.</p>
          <p className="mt-5">La siguiente fase consiste en convertir esa tracción en métricas de empresa repetible: separar ingresos recurrentes de proyectos, medir retención por cohortes, atribuir adquisición por canal y calcular CAC y payback.</p>
          <p className="mt-5 font-semibold">El objetivo no es inflar métricas, sino demostrar qué segmento compra, por qué permanece y qué canal permite adquirirlo de manera rentable.</p>
        </blockquote>
      </section>

      <Revenue />

      <section className="wrap my-24" aria-labelledby="hitos">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="hitos" className="h2">Próximos hitos, 6 a 12 meses</h2>
          <Origin kind="objetivo" />
        </div>
        <ol className="mt-8 border-t" style={{ borderColor: "var(--strong)" }}>
          {MILESTONES.map((m) => (
            <li key={m.id} className="grid gap-x-10 gap-y-3 border-b py-7 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]" style={{ borderColor: "var(--line)" }}>
              <div><h3 className="text-xl font-semibold">{m.title}</h3><p style={{ color: "var(--mut)" }}>{m.when}</p></div>
              <ul className="grid gap-2">{m.items.map((i) => <li key={i} className="flex gap-3"><span aria-hidden="true" className="mt-[0.45em] size-2.5 flex-none rounded-[2px] border" style={{ borderColor: "var(--ink)" }} />{i}</li>)}</ul>
            </li>
          ))}
        </ol>
        <p className="mt-5 max-w-[70ch]" style={{ color: "var(--mut)" }}>No se proyectan ingresos recurrentes hasta verificar el precio recurrente y cuántos clientes están suscritos. Prueba los supuestos de <Link className="link" href="/retencion#crecer">crecimiento</Link> y de <Link className="link" href="/canales#cac">CAC</Link>. El mapa completo de etapas del fundador está en <a className="link" href="https://paymex-safe.vercel.app">Pay Mex Safe</a>.</p>
      </section>

    </>
  );
}
