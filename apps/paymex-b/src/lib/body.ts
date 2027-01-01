/** Lee JSON con tope de tamaño. Devuelve una respuesta de error lista si no se puede. */
export async function readJson(req: Request, max = 8192): Promise<{ data: unknown } | { error: Response }> {
  const t = await req.text();
  if (t.length > max) return { error: Response.json({ error: "Solicitud demasiado grande." }, { status: 413 }) };
  try {
    return { data: JSON.parse(t) };
  } catch {
    return { error: Response.json({ error: "El cuerpo no es JSON válido." }, { status: 400 }) };
  }
}
