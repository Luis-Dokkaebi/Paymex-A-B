export const ROLES = ["Cliente", "Analista", "Aprobador", "Auditor"] as const;
export type Role = (typeof ROLES)[number];

export type Action = "crear" | "solicitar" | "analizar" | "aprobar" | "ver_bitacora" | "borrar";

/** Separación de funciones: quien analiza no aprueba; quien audita no modifica. */
export const MATRIX: Record<Role, readonly Action[]> = {
  Cliente: ["crear", "solicitar", "borrar"],
  Analista: ["analizar", "ver_bitacora"],
  Aprobador: ["aprobar", "ver_bitacora"],
  Auditor: ["ver_bitacora"],
};

export const can = (role: Role, action: Action) => MATRIX[role].includes(action);
