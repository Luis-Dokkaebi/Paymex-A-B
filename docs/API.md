# API

## Paymex A

Base: `https://paymex-a.vercel.app/api/v1`. Especificación en `/api/v1/openapi`.

| Método | Ruta | Acceso | Respuesta |
|---|---|---|---|
| GET | `/health` | Abierto | Estado y versión del modelo |
| GET | `/market` | Abierto | FIX de Banxico con `source`, `date` y `retrievedAt`, o `available: false` |
| POST | `/analyze` | `Authorization: Bearer <ENGINE_API_KEY>` | Escenarios, estrategias y precio indicativo |

Cuerpo de `/analyze` (igual que `/api/quote` en B):

| Campo | Tipo | Rango |
|---|---|---|
| `side` | texto | `exportador` o `importador` |
| `currency` | texto | USD, EUR, CAD, GBP, JPY, CNY |
| `amount` | número | 1,000 a 1,000,000,000 |
| `days` | entero | 1 a 365 |
| `ref` | número | 0.01 a 1,000 (MXN por unidad) |
| `coverage` | número | 0 a 1 |
| `deductible` | número, opcional | 0 a 0.05 |

Errores: `400` JSON roto, `401` llave, `413` más de 4 KB, `422` campos no válidos con `fields`, `503` sin llave configurada. Toda respuesta correcta trae `kind: "simulacion"`.

## Paymex B

| Método | Ruta | Respuesta |
|---|---|---|
| POST | `/api/quote` | Análisis más `source`: `motor-a` o `local` |
| GET | `/api/providers` | Proveedores conectados. Hoy `connected: 0` |
| POST | `/api/contact` | `{ contact: { name, company, email, consent }, operation }`. `503` si no hay destino |
| GET | `/api/health` | Qué integraciones están configuradas. Con `?motor=1` consulta al motor A y devuelve `engine: motor-a` o `local` |

## Conectar un proveedor autorizado

Implementa `ProtectionProvider` en `apps/paymex-b/src/lib/providers.ts` (`quote`, `bind`, `status`) y agrégalo a `PROVIDERS`. Antes de hacerlo hacen falta:

1. Convenio firmado y autorización verificada (`license`).
2. Identidad verificada, MFA y permisos aplicados en servidor.
3. Base de datos con bitácora del lado del servidor; la actual vive en el navegador.
4. Pantallas de contratación y pago, que hoy no existen a propósito.
5. Límite de solicitudes por cliente en ambas API.
