import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap py-24">
      <h1 className="wide text-3xl font-semibold">Esta página no existe</h1>
      <p className="mt-3" style={{ color: "var(--mut)" }}>Revisa la dirección o vuelve al simulador.</p>
      <Link href="/" className="btn mt-6">Ir a Cobertura</Link>
    </div>
  );
}
