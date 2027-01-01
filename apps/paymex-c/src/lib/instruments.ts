import type { InstrumentId } from "./shield";

/** Textos de cada instrumento. Ninguno es oferta: las condiciones reales las fija el contrato. */
export const INFO: Record<InstrumentId, { name: string; what: string; needs: string; risk: string }> = {
  nada: { name: "Sin cobertura", what: "Conservas todo el riesgo y toda la ganancia.", needs: "Nada.", risk: "La pérdida no tiene tope." },
  forward: { name: "Forward", what: "Fija hoy el tipo de cambio futuro.", needs: "Línea o garantía con la contraparte.", risk: "Te obliga aunque el mercado mejore, puede pedirte garantía y depende de que la contraparte cumpla." },
  opcion: { name: "Opción", what: "Te da un piso si cobras, o un techo si pagas.", needs: "Pagar la prima por adelantado.", risk: "La prima no se recupera y dependes de que la contraparte cumpla." },
  collar: { name: "Collar", what: "Limita la pérdida y también la ganancia.", needs: "Línea o garantía por la opción que vendes.", risk: "Renuncias a la ganancia fuera de la banda y dependes de que la contraparte cumpla." },
  swap: { name: "Swap / permuta", what: "Intercambia flujos en fechas pactadas.", needs: "Nocional, fechas, tasas y garantías acordadas.", risk: "Depende de que la contraparte cumpla, de las garantías y del costo de salir antes." },
  factoraje: { name: "Factoraje", what: "Adelanta el cobro de tu factura con descuento.", needs: "Que el deudor y la factura sean elegibles.", risk: "Con recurso, respondes si tu cliente no paga." },
  futuro: { name: "Futuros", what: "Contrato estándar en bolsa.", needs: "Cuenta, margen inicial y margen diario.", risk: "Puede pedirte más margen cualquier día y no replica exactamente tu monto ni tu fecha." },
};
