/** Origen de cada cifra. La interfaz nunca muestra un número sin su origen. */
export type Kind = "reportado" | "calculo" | "simulado" | "objetivo" | "medir" | "validacion" | "capturado" | "modelo" | "cotizacion" | "verificado";

export const KIND_LABEL: Record<Kind, string> = {
  reportado: "Dato reportado",
  calculo: "Cálculo derivado",
  simulado: "Escenario simulado",
  objetivo: "Objetivo",
  medir: "Por medir",
  validacion: "En validación",
  capturado: "Capturado por ti",
  modelo: "Modelo cuantitativo",
  cotizacion: "Cotización de proveedor",
  verificado: "Dato verificado",
};

/** Único lugar donde viven los datos reportados. Cambia aquí el valor, la fuente y la fecha. */
export const REPORTED = {
  clients: 52,
  paidUsd: 200_000,
  months: 6,
  source: "Fundador, documento «Actualización del roadmap» v2.0",
  updatedAt: "2027-01-01",
  caveat: "Datos reportados por el fundador; sujetos a conciliación con contratos, facturas y registros de cobro.",
} as const;

export const monthlyAverage = REPORTED.paidUsd / REPORTED.months;
/** Solo vale si los USD 200,000 corresponden a los mismos 52. */
export const perClient = REPORTED.paidUsd / REPORTED.clients;
export const perClientMonthly = perClient / REPORTED.months;

/** Supuestos iniciales de los simuladores. Ninguno describe a Pay Mex. */
export const ASSUMED = {
  cac: [
    { id: "eficiente", name: "Eficiente", cac: 500 },
    { id: "base", name: "Base", cac: 1_000 },
    { id: "conservador", name: "Conservador", cac: 2_000 },
  ],
  grossMargin: 0.6,
  monthlyRetention: 0.95,
  target: 70,
  months: 6,
  proposalToClient: 0.2,
} as const;

export interface Indicator {
  name: string;
  formula: string;
  target: string | null;
}

/** Indicadores de ajuste producto-mercado. `target` es objetivo de gestión, no resultado. */
export const PMF: Indicator[] = [
  { name: "Activación", formula: "Clientes nuevos que completan el primer flujo de valor / clientes nuevos", target: "70%–85%" },
  { name: "Uso recurrente", formula: "Clientes que vuelven a usar el producto en el periodo / clientes activos del periodo anterior", target: null },
  { name: "Retención mensual de pago", formula: "Clientes que siguen pagando al mes siguiente / clientes que pagaban", target: "95%, alto 97%" },
  { name: "Retención a 90 días", formula: "Clientes activos 90 días después del primer pago / clientes con al menos 90 días", target: "85%–92%" },
  { name: "Renovación", formula: "Contratos renovados / contratos elegibles para renovar", target: "85%–90%" },
  { name: "Piloto a cliente de pago", formula: "Pilotos que pasan a pagar / pilotos terminados", target: "25%–40%" },
  { name: "Expansión", formula: "Clientes que aumentan uso o gasto / clientes activos", target: null },
  { name: "Clientes por referencia", formula: "Clientes nuevos referidos / clientes nuevos", target: "15%–25%" },
  { name: "Razones de cancelación y pérdida", formula: "Conteo de cancelaciones y ventas perdidas por motivo declarado", target: null },
  { name: "Entrevistas de cancelación", formula: "Cancelaciones con entrevista / cancelaciones en que fue posible", target: "100%" },
];

export const MILESTONES: { id: string; title: string; when: string; items: string[] }[] = [
  { id: "A", title: "Validar la base", when: "Primero", items: [
    "Conciliar los 52 con contratos, actividad, pagos y fechas.",
    "Separar ingresos recurrentes de proyectos únicos.",
    "Contar por separado clientes activos, clientes que pagan y usuarios del producto.",
  ] },
  { id: "B", title: "Medir la venta", when: "En paralelo", items: [
    "Registrar de dónde viene cada prospecto.",
    "Medir el embudo: prospecto, reunión, piloto, propuesta, cliente que paga.",
    "Calcular CAC por canal y combinado, y cuánto dura el ciclo de venta.",
  ] },
  { id: "C", title: "Medir la permanencia", when: "Con fechas conciliadas", items: [
    "Construir cohortes de 30, 60, 90 y 180 días.",
    "Obtener la primera medición real de cancelación, renovación y expansión.",
    "Entrevistar a clientes que se quedaron y a los que se fueron.",
  ] },
  { id: "D", title: "Crecer", when: "6 a 12 meses", items: [
    "Pasar de 52 a 65–75 clientes o usuarios activos validados, sin mezclarlos.",
    "Activar 2 o 3 canales que generen oportunidades calificadas de forma repetible.",
    "Lograr que 15%–25% de las altas nuevas lleguen por referencia.",
  ] },
];

export const ARR_STEPS = [1_000, 10_000, 100_000] as const;
export const ARR_EXCLUDES = [
  "Implementaciones únicas",
  "Desarrollo a medida facturado una sola vez",
  "Volumen de pagos o comercio procesado",
  "Nocionales de operaciones FX",
  "Capital de clientes o proveedores",
  "Primas que pertenecen a terceros",
  "Ingresos no contratados o no cobrados, según la política contable",
];

/** Huecos de información que bloquean cada métrica. */
export const GAPS: { name: string; kind: Kind; state: string; need: string; href: string }[] = [
  { name: "CAC histórico", kind: "medir", state: "No calculado", need: "Falta el desglose de costes de adquisición.", href: "/canales#cac" },
  { name: "Retención histórica", kind: "medir", state: "Por medir con cohortes", need: "Faltan fechas de primer pago y cancelación.", href: "/retencion#cohortes" },
  { name: "ARR recurrente", kind: "medir", state: "Por conciliar y verificar", need: "Falta separar suscripciones de proyectos.", href: "/traccion#arr" },
  { name: "Product-market fit", kind: "validacion", state: "Hipótesis abierta", need: "Falta uso repetido, renovación y referencias.", href: "/retencion#pmf" },
  { name: "Product-channel fit", kind: "validacion", state: "Hipótesis abierta", need: "Falta saber de dónde llegó cada cliente.", href: "/canales" },
];
