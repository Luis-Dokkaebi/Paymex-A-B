import type { OperationInput } from "@/shared/quant/validate";

/**
 * Contrato que debe cumplir un proveedor autorizado para conectarse.
 * Hoy no hay ninguno: el registro está vacío y la interfaz no permite contratar.
 */
export interface ProviderQuote {
  quoteId: string;
  providerId: string;
  /** Precio que paga el cliente al proveedor. La tarifa de Pay Mex va aparte. */
  premium: { amount: number; currency: string };
  platformFee: { amount: number; currency: string };
  protectedAmount: number;
  validFrom: string;
  validTo: string;
  expiresAt: string;
  trigger: string;
  deductible: number;
  limit: number;
  exclusions: string[];
  termsUrl: string;
}

export interface ProtectionProvider {
  id: string;
  legalName: string;
  /** Autorización vigente y autoridad que la emite; se verifica antes de registrar al proveedor. */
  license: { authority: string; number: string; verifiedAt: string };
  quote(op: OperationInput): Promise<ProviderQuote>;
  bind(quoteId: string, consent: { signerId: string; acceptedAt: string; termsHash: string }): Promise<{ contractId: string }>;
  status(contractId: string): Promise<"pendiente" | "vigente" | "liquidado" | "rechazado">;
}

export const PROVIDERS: readonly ProtectionProvider[] = [];
