import type { VentureData } from "@/shared/ui/VentureN4";

/** Entrada 21B para el mapa venture-n4. Cifras económicas: simulación editable dentro del componente. */
export const VENTURE: VentureData = {
  id: "21B", key: "paymex-risk-treasury-b", nombre: "Paymex Risk & Treasury", marca: "FX Protection", capa: "PAY MEX", regulado: true,
  cat: "Protección cambiaria para comercio exterior", repo: "Paymex-A-B", rama: "claude/adoring-ride-6c629o", urls: ["https://paymex-b.vercel.app"],
  tagline: "Conoce tu exposición, compara el costo de protegerla y decide cuánto transferir.",
  problema: "El exportador pacta hoy y cobra en 60 días: no sabe cuántos pesos recibirá ni cuánto cuesta asegurarlo.",
  solucion: "Registro de la operación, diagnóstico, estimación de costo y solicitud a un proveedor autorizado.",
  icp: "PyME mexicana que cobra o paga en dólares a 30, 60 o 90 días", comprador: "Dueño, CFO o contador",
  unidad: "Tarifa tecnológica por operación o suscripción", tam: 15000, geo: "México; luego LatAm",
  alternativas: "No cubrirse, llamar al banco", competidores: "Mesas de cambio, bancos, software de tesorería",
  integraciones: "Motor A por API, proveedores autorizados (ninguno conectado)", datos: "Operaciones del cliente, guardadas en su navegador en la demo",
  cambio: "Historial de operaciones, documentos y decisiones",
  fm: { idea: "Mostrar el costo de la incertidumbre antes de aceptarla", producto: "Simulador, diagnóstico, estimación, solicitud y seguimiento",
    dist: "Exportadores, importadores y contadores", ingresos: "Tarifa por operación, separada de la prima del proveedor", contratacion: "Ventas B2B y cumplimiento",
    fundraising: "Convenio con proveedor autorizado, seguridad y distribución", pmf: "Clientes que protegen otra factura en 90 días", escala: "Más divisas y corredores",
    canal2: "Despachos contables y agentes aduanales (propuesta)", canal3: "Simulador público", canal4: "Integración con ERP y facturación",
    metricas: ["Simulación a solicitud", "Solicitud a contrato", "Recompra", "Margen por operación"], retencion: "Empresas que protegen otra factura en 90 días" },
  phone: { app: "Paymex Risk", campos: [["Cobro", "USD 1,000,000"], ["Plazo", "60 días"], ["Referencia", "19.60 (ejemplo)"], ["Protección", "80%"]],
    final: "Solicitud lista para un proveedor autorizado (simulado)" },
  ag: [["Registro", "Toma los datos de la factura", "Monto, divisa y fecha", "USD 1,000,000 a 60 días (DEMO)", "Escritura en borrador"],
    ["Diagnóstico", "Mide la exposición", "Operación", "Si termina en 17.00: −MXN 2,600,000 (ejemplo)", "Cálculo"],
    ["Alternativas", "Compara forward, opción e indemnización", "Escenarios", "Forward fija; opción limita (DEMO)", "Lectura"],
    ["Estimación", "Separa el costo por componentes", "Cobertura elegida", "Costo estimado con supuestos (DEMO)", "Cálculo"],
    ["Expediente", "Reúne documentos y consentimiento", "Factura y aceptación", "Huella SHA-256 de la factura (DEMO)", "Escritura en borrador"]],
  validador: "Toda cifra dice si es simulación, estimación o cotización real", gate: "El cliente decide y un proveedor autorizado confirma",
  eco: { arpa: 320, cac: 1900, margen: 0.78, churn: 0.025, lp: 0.25, pc: 0.35, c12: 45, c24: 170 },
};
