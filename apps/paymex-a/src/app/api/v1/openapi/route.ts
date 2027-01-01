import { CURRENCIES } from "@/shared/quant/validate";
import { MODEL_VERSION } from "@/shared/quant/analysis";

const json = (description: string) => ({ description, content: { "application/json": { schema: { type: "object" } } } });

export const GET = () =>
  Response.json({
    openapi: "3.1.0",
    info: { title: "Medallion LATAM Engine", version: MODEL_VERSION, description: "Cálculos de simulación. Ninguna respuesta es una cotización." },
    servers: [{ url: "https://paymex-a.vercel.app/api/v1" }],
    components: {
      securitySchemes: { llave: { type: "http", scheme: "bearer" } },
      schemas: {
        Operacion: {
          type: "object",
          required: ["side", "currency", "amount", "days", "ref", "coverage"],
          properties: {
            side: { enum: ["exportador", "importador"] },
            currency: { enum: CURRENCIES },
            amount: { type: "number", minimum: 1000, maximum: 1e9 },
            days: { type: "integer", minimum: 1, maximum: 365 },
            ref: { type: "number", minimum: 0.01, maximum: 1000, description: "MXN por unidad de divisa" },
            coverage: { type: "number", minimum: 0, maximum: 1 },
            deductible: { type: "number", minimum: 0, maximum: 0.05, default: 0 },
          },
        },
      },
    },
    paths: {
      "/health": { get: { summary: "Estado del motor", responses: { 200: json("Motor disponible") } } },
      "/market": { get: { summary: "Tipo de cambio FIX con fuente y fecha", responses: { 200: json("Dato, o available:false sin token"), 502: json("Banxico no respondió") } } },
      "/analyze": {
        post: {
          summary: "Escenarios, estrategias y precio indicativo",
          security: [{ llave: [] }],
          requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/Operacion" } } } },
          responses: { 200: json("Análisis con kind: simulacion"), 401: json("Llave incorrecta"), 422: json("Datos no válidos"), 503: json("Sin llave configurada") },
        },
      },
    },
  });
