export interface Contact {
  name: string;
  company: string;
  email: string;
  consent: true;
}

export function parseContact(raw: unknown): { ok: true; value: Contact } | { ok: false; errors: Record<string, string> } {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const str = (k: string, max: number, msg: string) => {
    const v = typeof r[k] === "string" ? (r[k] as string).trim() : "";
    if (!v || v.length > max) errors[k] = msg;
    return v;
  };
  const name = str("name", 100, "Escribe tu nombre.");
  const company = str("company", 120, "Escribe el nombre de la empresa.");
  const email = str("email", 160, "Escribe un correo.");
  if (!errors.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = "Revisa el correo: debe verse como nombre@empresa.com.";
  if (r.consent !== true) errors.consent = "Acepta el uso de tus datos para poder contactarte.";
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { name, company, email, consent: true } };
}
