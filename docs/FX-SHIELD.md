# FX Shield (sitio C)

Flujo: registrar, medir, comparar, solicitar y monitorear. Todo resultado es simulación: no hay proveedor ni mercado conectado.

## Dónde vive cada cosa

| Pieza | Archivo en `apps/paymex-c/src` |
|---|---|
| Contrato de entrada y salida, validación | `lib/shield.ts` |
| Cálculo, solo servidor | `lib/server/` |
| Equilibrio de la matriz editable | `lib/game.ts` |
| Lectura de CFDI en el navegador | `lib/cfdi.ts` |
| Estados, alertas y resumen | `lib/exposures.ts` |
| Estado de cada modelo e integración | `lib/science.ts` |

No importes `lib/server/` desde un componente con `"use client"`: entregaría el motor al navegador.

## API

- `POST /api/analisis`: recibe `ShieldInput`, devuelve `ShieldResult`. 422 con `fields` si hay errores, 413 si rebasa 4 KB. No guarda la operación.
- `POST /api/revision`: `{ "shock": boolean }`, devuelve `Review`. No aplica ningún cambio.

## Esquema de datos

`ExposureRecord`, en `localStorage` con la llave `paymex-c:shield:v1`:

| Campo | Contenido |
|---|---|
| `id`, `name`, `due` | Referencia, nombre y vencimiento (AAAA-MM-DD) |
| `input` | Sentido, divisa, monto, plazo, referencia, margen, cobertura, presupuesto y preferencias |
| `docs` | Nombre y SHA-256 de cada archivo; nunca el archivo |
| `instrument`, `estimate` | Alternativa elegida y costo del modelo, o `null` |
| `status` | `Borrador`, `Cotización recibida` o `Cancelada`. `Vencida` se deriva de la fecha |
| `quotes` | Cotizaciones que capturó el usuario, sin verificar |
| `settled` | Tipo de cambio final y resultado con y sin cobertura |

`Enviada`, `Aceptada por cliente` y `Confirmada por proveedor` existen en la lista, pero ningún código las asigna hasta que haya un proveedor conectado.

## Integraciones pendientes

1. Proveedor habilitado: contrato, autorización verificada y adaptador con la interfaz `ProtectionProvider` de `apps/paymex-b/src/lib/providers.ts`.
2. Mercado en vivo, con fuente, fecha y hora.
3. OCR para PDF e imágenes.
4. Cuentas, roles, base de datos cifrada, respaldos y bitácora en servidor.
5. Modelo de colas pesadas: la prueba Acerbi-Szekely rechaza el VaR normal sobre la serie sintética.
6. Calibración de HMM y volatilidad con datos reales; Rough Bergomi, HJB y juego bayesiano.
7. Riesgo de contraparte (CVA) y riesgo de base medido.
8. Revisión legal y regulatoria por jurisdicción.
