import Link from "next/link";
import { Equations, Models } from "./Model";

const REASONS = [
  ["Sin reservas inmóviles", "Evita inmovilizar grandes reservas para respaldar cada exposición."],
  ["Sin posiciones propias", "Reduce la necesidad de financiarlas y de asumir directamente el riesgo de mercado."],
  ["Sin absorber pérdidas ajenas", "Evita convertir el balance de Pay Mex en el primer absorbente de pérdidas de clientes."],
  ["Menos complejidad", "Reduce la carga operativa, de liquidez, custodia, conciliación y gobierno de fondos."],
  ["Recursos al producto", "Concentra el dinero en medición cuantitativa, teoría de juegos, gestión de exposición, comparación de rutas y orquestación de proveedores."],
  ["Cada quien en lo suyo", "Bancos, intermediarios y proveedores autorizados aportan ejecución, liquidez o instrumentos. Pay Mex aporta análisis, coordinación, trazabilidad y experiencia de usuario."],
];

/** true: el sitio ya lo captura o lo calcula. */
const RECORD: [string, [string, boolean][]][] = [
  ["La operación", [
    ["Cliente y perfil empresarial", false],
    ["Factura, monto, moneda y sentido: por cobrar o por pagar", true],
    ["Moneda base y moneda extranjera", true],
    ["Tipo de cambio de referencia", true],
    ["Fecha y hora de esa referencia", false],
    ["Fecha esperada de cobro o pago", true],
    ["Plazo de 30, 60 o 90 días, o personalizado", true],
  ]],
  ["Tus límites", [
    ["Sensibilidad del margen al tipo de cambio", true],
    ["Tolerancia al riesgo y presupuesto máximo de cobertura", true],
  ]],
  ["Las ofertas", [
    ["Cotizaciones recibidas de proveedores", true],
    ["Instrumentos disponibles y sus condiciones", true],
    ["Costo total y requisitos", true],
    ["Prima, spread, comisiones y colateral por separado", false],
    ["Proveedor, contraparte, jurisdicción y estatus de validación", false],
  ]],
  ["El seguimiento", [
    ["Vencimientos y conciliación", true],
    ["Confirmaciones, pagos e incidencias", false],
  ]],
];

const ROLES = [
  ["Mide, compara y da seguimiento", "Pay Mex", "Simulación disponible"],
  ["Cotiza y pone el precio", "Proveedor habilitado", "Ninguno conectado"],
  ["Contrata", "Tú, con el proveedor", "No disponible"],
  ["Ejecuta y, si aplica, custodia", "Proveedor habilitado", "No disponible"],
  ["Asume el riesgo que cubriste", "Proveedor, según contrato", "No disponible"],
  ["Asume lo que no cubriste", "Tú", "Siempre"],
];

const PLAYERS = [
  ["Cliente", "Estabilidad de flujo y protección de margen."],
  ["Proveedor de cobertura", "Una prima o spread suficiente para asumir o intermediar el riesgo."],
  ["Contraparte", "Limitar exposición, colateral y riesgo de incumplimiento."],
  ["Mercado", "Determina los precios y la liquidez disponibles."],
  ["Pay Mex", "Asignar cada exposición a la ruta más eficiente y compatible con sus restricciones."],
];

const mut = { color: "var(--mut)" };
const split = "grid items-start gap-x-14 gap-y-5 lg:grid-cols-2";

/** La tesis completa, en el orden del documento: tesorería, modelo híbrido, juegos, matemáticas y motor. */
export function Strategy() {
  return (
    <>
      <section className="wrap mt-20 lg:mt-24" aria-labelledby="t-tesoreria">
        <div className={split}>
          <h2 id="t-tesoreria" className="h2">Por qué empezamos sin tesorería propia</h2>
          <p className="text-lg leading-relaxed">Operar al inicio sin tesorería propia responde a disciplina de capital y reducción de complejidad.</p>
        </div>
        <dl className="mt-10 grid gap-x-14 sm:grid-cols-2">{REASONS.map(([a, b]) => <div key={a} className="border-t py-5" style={{ borderColor: "var(--line)" }}><dt className="text-lg font-semibold">{a}</dt><dd className="mt-1 leading-relaxed" style={mut}>{b}</dd></div>)}</dl>
        <p className="mt-6 max-w-[78ch] text-lg leading-relaxed"><b className="font-semibold">La tesorería propia no se descarta.</b> Queda como módulo empresarial posterior, sujeto a nueva inversión, capital dedicado, evaluación de solvencia, marco regulatorio, gobierno de riesgos, asesoría legal especializada y autorizaciones. Hoy no existe.</p>
      </section>

      <section className="wrap mt-24" aria-labelledby="t-hibrido">
        <div className={split}>
          <h2 id="t-hibrido" className="h2">Pay Mex coordina.<br />El proveedor ejecuta.</h2>
          <p className="text-lg leading-relaxed">Pay Mex compara y coordina alternativas; el proveedor habilitado ejecuta la operación contractual. Pay Mex no garantiza tu capital: hoy no hay reserva ni contrato que lo respalde.</p>
        </div>
        <div className="scroll-x mt-10" tabIndex={0} role="region" aria-label="Quién hace qué">
          <table className="tbl">
            <thead><tr><th className="max-sm:px-1.5">Función</th><th className="max-sm:px-1.5">Quién</th><th className="max-sm:px-1.5">Hoy</th></tr></thead>
            <tbody>{ROLES.map(([a, b, c]) => <tr key={a}><th scope="row" className="font-semibold max-sm:px-1.5">{a}</th><td className="max-sm:px-1.5">{b}</td><td className="max-sm:px-1.5" style={mut}>{c}</td></tr>)}</tbody>
          </table>
        </div>
        <h3 className="mt-14 text-2xl font-semibold">Qué registra y administra de cada operación</h3>
        <div className="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {RECORD.map(([group, items]) => (
            <div key={group}>
              <h4 className="border-b pb-2 font-semibold" style={{ borderColor: "var(--strong)" }}>{group}</h4>
              <ul>{items.map(([t, ok]) => <li key={t} className="border-b py-2.5 text-[0.9375rem] leading-snug" style={{ borderColor: "var(--line)" }}>{t}{!ok && " "}{!ok && <span className="tag" data-tone="warn">Pendiente</span>}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-24 py-20" style={{ background: "var(--sunken)" }} aria-labelledby="t-juegos">
        <div className="wrap">
          <div className={split}>
            <h2 id="t-juegos" className="h2">Por qué teoría de juegos para la paridad y el riesgo</h2>
            <p className="text-lg leading-relaxed">El tipo de cambio no depende de una sola variable ni de un pronóstico puntual. Resulta de participantes con incentivos distintos: importadores, exportadores, bancos, intermediarios, fondos, bancos centrales, empresas con necesidades de liquidez y agentes expuestos a eventos macroeconómicos y geopolíticos.</p>
          </div>
          <h3 className="mt-12 text-xl font-semibold">Qué busca cada quien</h3>
          <dl className="mt-4 border-t" style={{ borderColor: "var(--strong)" }}>{PLAYERS.map(([a, b]) => <div key={a} className="grid gap-x-10 gap-y-1 border-b py-4 sm:grid-cols-[14rem_minmax(0,1fr)]" style={{ borderColor: "var(--strong)" }}><dt className="font-semibold">{a}</dt><dd>{b}</dd></div>)}</dl>
          <p className="mt-6 max-w-[78ch] text-lg leading-relaxed">No predice con certeza el tipo de cambio. Modela incentivos, estrategias, escenarios, selección de contrapartes y posibles respuestas ante cambios del mercado. Hoy el simulador incluye a dos: cliente y proveedor.</p>

          <h2 className="h2 mt-20">El marco matemático</h2>
          <Equations />
        </div>
      </section>

      <section className="wrap mt-24" aria-labelledby="t-motor">
        <div className={split}>
          <h2 id="t-motor" className="h2">Motor cuantitativo: qué hace cada modelo</h2>
          <p className="text-lg leading-relaxed">Ningún modelo está de adorno. Cada uno tiene una función, entradas, salidas, límites y un estado de validación. <Link className="link" href="/modelo">Ver las pruebas</Link></p>
        </div>
        <Models />
      </section>
    </>
  );
}
