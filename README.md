# Paymex A-B

Dos productos sobre riesgo cambiario, construidos desde el documento maestro «Incisos A y B», y el sitio de Pay Mex Safe.

| | Producto | Carpeta | Sitio |
|---|---|---|---|
| **A** | Medallion LATAM Engine: motor cuantitativo, agentes, ciberdefensa y API | `apps/paymex-a` | https://paymex-a.vercel.app |
| **B** | Pay Mex Risk & Treasury: simulador comercial para importadores y exportadores | `apps/paymex-b` | https://paymex-b.vercel.app |
| **C** | Pay Mex Safe: pitch, FX Shield (cinco pasos), modelo, tracción, canales y retención | `apps/paymex-c` | https://paymex-c.vercel.app |

Todo es simulación. Ningún sitio custodia fondos, emite pólizas, ejecuta órdenes ni ofrece cotizaciones contractuales. No hay proveedores financieros conectados.

## Estructura

- `shared/`: fuente única del cálculo (`quant/`), la seguridad (`security/`) y la interfaz común (`ui/`).
- `apps/*/src/shared/`: copia de `shared/`, para que cada proyecto de Vercel sea autocontenido. **No la edites**: cambia `shared/` y corre `npm run sync`. `npm test` falla si difieren.
- `tests/`: pruebas de cálculo, agentes, seguridad y puente entre B y A.
- `apps/paymex-c/src/lib/metrics.ts`: datos reportados, su fuente y fecha, supuestos y objetivos del sitio C. Edita ahí.
- `docs/FX-SHIELD.md`: flujo, esquema de datos, variables y pendientes del sitio C.
- `docs/API.md`: las dos API y el contrato para conectar un proveedor.
- `apps/paymex-{a,b}/public/n4/venture-n4.js`: copia exacta de `Luis-Dokkaebi/Pay-Mex-deep-supplier` → `n4/venture-n4.js`. Las ventures 21A y 21B se registran en tiempo de ejecución desde `src/lib/venture.ts`. C no lo incluye: el módulo proyecta ARR y LTV, y el documento de C lo prohíbe sin datos verificados.

## Desarrollo

```bash
npm install && npm test
cd apps/paymex-a && npm install && cp .env.example .env.local && npm run dev -- -p 4101
cd apps/paymex-b && npm install && cp .env.example .env.local && npm run dev -- -p 4102
cd apps/paymex-c && npm install && npm run dev -- -p 4103   # sin variables
```

## Despliegue

Cada app es un proyecto de Vercel aparte, con sus propias variables y secretos:

```bash
npm run sync
cd apps/paymex-a && npx vercel deploy --prod   # proyecto paymex-a
cd apps/paymex-b && npx vercel deploy --prod   # proyecto paymex-b
```

El sitio C está conectado a GitHub: cada cambio en `main` se publica solo y cada push a otra rama crea una vista previa. No lo publiques desde `apps/paymex-c` con el CLI: su carpeta raíz ya está configurada en Vercel.

`ENGINE_API_KEY` debe tener el mismo valor en A y B. Las demás variables están en cada `.env.example`.

## Qué es real y qué es supuesto

- **Supuestos editables:** tipo de cambio 19.60 (ejemplo del documento), volatilidad 12%, tasas, costos de instrumentos, cargas del precio, matriz de regímenes.
- **Implementado:** escenarios con cambio de régimen y saltos, Garman-Kohlhagen, CVaR, optimización robusta en malla, GARCH/HAR/EWMA fuera de muestra, backtest, Stackelberg simple, bitácora SHA-256 encadenada.
- **No implementado:** Rough Bergomi, MPC/HJB, juegos de Nash/bayesianos/diferenciales, swaps, inicio de sesión, MFA y permisos en servidor. Los roles del panel de B son una demostración en el navegador.
- **Sin probar con servicio real:** lectura del FIX de Banxico (requiere `BANXICO_TOKEN`) y envío de contacto (requiere `CONTACT_WEBHOOK_URL`).

Las operaciones y documentos de B se quedan en el navegador del visitante; de cada archivo solo se guarda nombre y huella. En C, el desglose y los canales se guardan en el navegador; el CSV de clientes solo vive en memoria.
