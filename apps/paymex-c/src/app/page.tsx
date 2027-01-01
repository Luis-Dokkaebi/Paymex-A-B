import Link from "next/link";
import { Exposure } from "@/components/Exposure";
import { Origin } from "@/components/Source";
import { GAPS, monthlyAverage, REPORTED } from "@/lib/metrics";
import { fmt } from "@/shared/quant/format";

const ROLES = [
  ["Mide, compara y da seguimiento", "Pay Mex", "Simulación disponible"],
  ["Cotiza y pone el precio", "Proveedor habilitado", "Ninguno conectado"],
  ["Contrata", "Tú, con el proveedor", "No disponible"],
  ["Ejecuta y, si aplica, custodia", "Proveedor habilitado", "No disponible"],
  ["Asume el riesgo que cubriste", "Proveedor, según contrato", "No disponible"],
  ["Asume lo que no cubriste", "Tú", "Siempre"],
];

const big = "h2 max-w-[22ch]";

export default function Page() {
  return (
    <>
      <section className="wrap pt-12 lg:pt-20" aria-labelledby="titulo">
        <h1 id="titulo" className="wide max-w-[17ch] text-[clamp(2.3rem,6.4vw,5rem)] font-semibold leading-[1]">Vendiste bien. El dólar se comió tu margen.</h1>
        <p className="mt-7 max-w-[56ch] text-xl leading-relaxed sm:text-2xl sm:leading-[1.5]">
          Gerry, uno de los grandes beneficios de desarrollar un motor de riesgo cambiario dentro de Pay Mex Safe es que podemos convertir la volatilidad del tipo de cambio en un riesgo medible, cuantificable y gestionable.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/fx-shield" className="btn">Analizar exposición</Link>
          <Link href="#problema" className="btn btn-2">Ver el problema</Link>
        </div>
      </section>

      <section id="problema" className="wrap mt-24 grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" aria-labelledby="t-problema">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 id="t-problema" className={big}>Nadie lo llama pérdida. Le dicen “así estuvo el dólar”.</h2>
          <p className="mt-6 text-lg leading-relaxed">Hoy muchos importadores y exportadores absorben pérdidas cambiarias durante los 30, 60 o 90 días que esperan recibir o liquidar sus operaciones.</p>
          <p className="mt-4 text-lg leading-relaxed">Nuestro motor permitiría anticipar escenarios, calcular pérdidas potenciales, evaluar probabilidades y comparar estrategias de cobertura mediante teoría de juegos, modelos estocásticos y optimización cuantitativa.</p>
          <details className="panel mt-7 p-5">
            <summary className="font-semibold">Explícamelo sencillo</summary>
            <p className="mt-3 leading-relaxed">Vendiste hoy, pero cobras en 60 días. Nadie sabe si va a llover sobre el precio del dólar en ese tiempo. Pay Mex mide cuánto te mojarías y compara los paraguas disponibles. El paraguas lo vende y lo sostiene un proveedor habilitado, no Pay Mex.</p>
          </details>
        </div>
        <Exposure />
      </section>

      <section className="mt-28 py-20" style={{ background: "var(--ink)", color: "#fff" }} aria-labelledby="t-ventaja">
        <div className="wrap">
          <h2 id="t-ventaja" className="wide max-w-[20ch] text-[clamp(2rem,5.2vw,4rem)] font-semibold leading-[1.04]">No apostamos al dólar. Le ponemos precio al riesgo.</h2>
          <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <p className="max-w-[52ch] text-xl leading-relaxed">La ventaja estratégica es que no dependemos de acertar si el dólar sube o baja: buscamos determinar cuánto riesgo existe, cuánto cuesta transferirlo y cuál es la alternativa más eficiente para cada operación.</p>
            <ul className="grid content-start gap-3 text-lg" style={{ color: "#c9d4cf" }}>
              <li><Link className="link" style={{ color: "#fff" }} href="/fx-shield">Pruébalo con una operación</Link>: cinco pasos, de la factura a la conciliación.</li>
              <li><Link className="link" style={{ color: "#fff" }} href="/modelo">Revisa el modelo</Link>: supuestos, pruebas y lo que todavía falla.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="wrap mt-28" aria-labelledby="t-negocio">
        <div className="grid gap-x-14 gap-y-8 lg:grid-cols-2">
          <h2 id="t-negocio" className={big}>El negocio no necesita un banco adentro</h2>
          <p className="text-lg leading-relaxed">Esto nos permite ofrecer protección cambiaria a través de proveedores financieros habilitados, sin necesitar una tesorería propia en la primera etapa. Además, podemos generar ingresos mediante servicios de análisis, gestión de exposición y coordinación de coberturas.</p>
        </div>
        <div className="scroll-x mt-10" tabIndex={0} role="region" aria-label="Quién hace qué">
          <table className="tbl">
            <thead><tr><th className="max-sm:px-1.5">Función</th><th className="max-sm:px-1.5">Quién</th><th className="max-sm:px-1.5">Hoy</th></tr></thead>
            <tbody>{ROLES.map(([a, b, c]) => <tr key={a}><th scope="row" className="font-semibold max-sm:px-1.5">{a}</th><td className="max-sm:px-1.5">{b}</td><td className="max-sm:px-1.5" style={{ color: "var(--mut)" }}>{c}</td></tr>)}</tbody>
          </table>
        </div>
        <div className="mt-14 grid gap-x-14 gap-y-8 lg:grid-cols-2">
          <div>
            <h3 className="text-2xl font-semibold">Primero el cerebro</h3>
            <p className="mt-3 text-lg leading-relaxed">La decisión de quitar la tesorería propia no reduce la ambición cuantitativa; ordena la secuencia de construcción. El dinero va a medir exposición, comparar rutas y coordinar proveedores, no a inmovilizar reservas ni a absorber las pérdidas de los clientes.</p>
          </div>
          <div>
            <h3 className="text-2xl font-semibold">Después, tal vez, la tesorería</h3>
            <p className="mt-3 text-lg leading-relaxed">Solo cuando haya escala, demanda comprobada, capital dedicado y estructura regulatoria. Sería un módulo aparte, financiado por una ronda o vehículo separado. Hoy no existe.</p>
          </div>
        </div>
      </section>

      <section className="wrap mt-28" aria-labelledby="t-traccion">
        <h2 id="t-traccion" className={big}>Ya hay quien paga</h2>
        <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div className="src p-6 sm:p-8" data-kind="reportado">
            <Origin kind="reportado" />
            <dl className="mt-7 grid gap-7 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-12">
              <div className="flex flex-col-reverse justify-end"><dt className="mt-2 max-w-[20ch]">usuarios/clientes activos, validados manualmente</dt><dd className="num text-[clamp(3rem,7vw,4.6rem)] leading-none">{REPORTED.clients}</dd></div>
              <div className="flex flex-col-reverse justify-end"><dt className="mt-2">pagados en {REPORTED.months} meses</dt><dd className="num text-[clamp(2.1rem,4.4vw,3.6rem)] leading-none whitespace-nowrap lg:leading-[1.28]"><span className="text-[0.42em]">USD </span>{fmt(REPORTED.paidUsd)}</dd></div>
            </dl>
            <p className="mt-7 border-t pt-4 text-sm" style={{ borderColor: "var(--line)", color: "var(--mut)" }}>{REPORTED.caveat}</p>
          </div>
          <div className="src flex flex-col p-6 sm:p-8" data-kind="calculo">
            <Origin kind="calculo" />
            <p className="mt-6 font-semibold">Promedio mensual de pagos</p>
            <p className="num text-3xl">USD {fmt(monthlyAverage, 2)}</p>
            <p style={{ color: "var(--mut)" }}>No es MRR: no se ha comprobado que se repita.</p>
            <Link href="/traccion" className="btn btn-2 mt-6 self-start lg:mt-auto">Ver la tracción completa</Link>
          </div>
        </div>
      </section>

      <section className="wrap mt-28 grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" aria-labelledby="t-dificil">
        <div>
          <h2 id="t-dificil" className={big}>Lo difícil, sin maquillaje</h2>
          <p className="mt-5 text-lg leading-relaxed" style={{ color: "var(--mut)" }}>Cualquiera enseña una gráfica que sube. Esto es lo que todavía no sabemos y cómo lo vamos a saber.</p>
        </div>
        <ul className="border-t" style={{ borderColor: "var(--strong)" }}>
          <li className="grid gap-x-6 gap-y-1 border-b py-4 sm:grid-cols-[13rem_minmax(0,1fr)_auto]" style={{ borderColor: "var(--line)" }}><b className="font-semibold">Proveedor habilitado</b><span>Ninguno conectado. <span style={{ color: "var(--mut)" }}>Sin él no hay cobertura que vender.</span></span><Link className="link" href="/fx-shield#solicitar">Qué se le pide</Link></li>
          {GAPS.map((g) => (
            <li key={g.name} className="grid gap-x-6 gap-y-1 border-b py-4 sm:grid-cols-[13rem_minmax(0,1fr)_auto]" style={{ borderColor: "var(--line)" }}>
              <b className="font-semibold">{g.name}</b><span>{g.state}. <span style={{ color: "var(--mut)" }}>{g.need}</span></span><Link className="link" href={g.href}>Cómo se mide<span className="sr-only">: {g.name}</span></Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-28 py-20" style={{ background: "var(--sunken)" }} aria-labelledby="t-vision">
        <div className="wrap">
          <h2 id="t-vision" className="wide max-w-[19ch] text-[clamp(2rem,5.2vw,4rem)] font-semibold leading-[1.04]">Lo inevitable deja de serlo</h2>
          <p className="mt-8 max-w-[58ch] text-xl leading-relaxed sm:text-2xl sm:leading-[1.5]">En otras palabras, Pay Mex Safe puede transformar una pérdida que hoy muchas empresas consideran inevitable en un riesgo que se puede medir, administrar y proteger. Y construir sobre esa infraestructura una plataforma financiera escalable internacionalmente.</p>
          <Link href="/fx-shield" className="btn mt-9">Analizar exposición</Link>
        </div>
      </section>
    </>
  );
}
