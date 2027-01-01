/** Estado real de cada pieza. Cambia aquí solo con evidencia: prueba automatizada o servicio conectado. */
export type State = "Probado" | "Prototipo" | "Investigación" | "Pendiente";

export const MODELS: { name: string; does: string; inputs: string; output: string; limit: string; state: State }[] = [
  { name: "Monte Carlo", does: "Simula trayectorias del tipo de cambio y el resultado de tu operación.", inputs: "Referencia, plazo, tasas y volatilidad supuestas.", output: "Distribución, percentiles, VaR y CVaR.", limit: "Vale lo que valen sus supuestos. Se centra en el forward: no opina sobre la dirección.", state: "Probado" },
  { name: "VaR y CVaR", does: "Resumen la cola de pérdidas al 95%.", inputs: "Trayectorias o rendimientos.", output: "Umbral de pérdida y pérdida media más allá de él.", limit: "No dicen cuál es la pérdida máxima.", state: "Probado" },
  { name: "HMM y cadenas de Markov", does: "Estiman en qué régimen está el mercado y qué tan fácil es cambiar.", inputs: "Rendimientos diarios.", output: "Probabilidad por régimen y matriz de transición.", limit: "Parámetros supuestos. Falta estimarlos con datos de mercado.", state: "Prototipo" },
  { name: "Volatilidad: EWMA, GARCH y HAR", does: "Pronostican la volatilidad del día siguiente y compiten entre sí.", inputs: "Rendimientos diarios.", output: "Volatilidad anual y error fuera de muestra.", limit: "Comparados solo sobre una serie sintética.", state: "Prototipo" },
  { name: "Rough Bergomi", does: "Modelaría la memoria corta e irregular de la volatilidad.", inputs: "Superficie de opciones.", output: "Trayectorias de volatilidad.", limit: "No está implementado ni calibrado.", state: "Investigación" },
  { name: "Teoría de juegos", does: "Modela los incentivos entre cliente y proveedor.", inputs: "Pagos por estrategia.", output: "Equilibrio de Nash y su sensibilidad.", limit: "Dos jugadores e información completa. Falta la versión bayesiana y más contrapartes.", state: "Prototipo" },
  { name: "Comparación de coberturas", does: "Ordena instrumentos por riesgo de cola y costo, dentro de tus límites.", inputs: "Operación, presupuesto, garantía y preferencia de ganancia.", output: "Alternativa sugerida y motivos de exclusión.", limit: "Costos supuestos hasta tener cotizaciones.", state: "Prototipo" },
  { name: "Riesgo actuarial y de base", does: "Mide cuánto puede separarse el instrumento de tu exposición.", inputs: "Nocional y desvío supuesto.", output: "Desvío típico en pesos.", limit: "Falta medirlo con precios reales.", state: "Prototipo" },
  { name: "Hurst y Lyapunov", does: "Describirían persistencia y sensibilidad del sistema.", inputs: "Series largas de mercado.", output: "Indicadores de contexto.", limit: "No se usan: aislados no son señal de compra ni alarma.", state: "Investigación" },
  { name: "Control óptimo (HJB)", does: "Diría cuándo revisar, mantener o pedir otra cotización.", inputs: "Estado, costos y restricciones en el tiempo.", output: "Política de revisión.", limit: "No implementado. El monitor usa reglas simples de fecha, costo y evidencia.", state: "Pendiente" },
];

export const PLATFORM: { name: string; note: string; state: State }[] = [
  { name: "Lectura de factura electrónica (CFDI)", note: "Extrae monto, divisa, fecha y tipo de cambio en tu navegador.", state: "Probado" },
  { name: "Lectura de PDF e imágenes (OCR)", note: "Se adjuntan, pero los datos se capturan a mano.", state: "Pendiente" },
  { name: "Validación de entradas y cálculo en servidor", note: "El motor no se entrega al navegador.", state: "Probado" },
  { name: "Bitácora encadenada con SHA-256", note: "Detecta alteraciones. Vive en tu navegador.", state: "Prototipo" },
  { name: "Datos de mercado en vivo", note: "Hoy la referencia la captura el usuario.", state: "Pendiente" },
  { name: "Conexión con proveedores", note: "Requiere contrato, autorización verificada e interfaz.", state: "Pendiente" },
  { name: "Cuentas, roles y separación de funciones", note: "No hay inicio de sesión. Nada sensible debe capturarse aquí.", state: "Pendiente" },
  { name: "Cifrado en reposo, respaldos y restauración", note: "El servidor no almacena operaciones, así que aún no aplica.", state: "Pendiente" },
  { name: "Monitoreo, respuesta a incidentes y revisión legal", note: "Necesarios antes de ofrecer cualquier producto financiero.", state: "Pendiente" },
];
