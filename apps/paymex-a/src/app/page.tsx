import { Coverage } from "@/components/Coverage";
import { VentureN4 } from "@/shared/ui/VentureN4";
import { VENTURE } from "@/lib/venture";

export default function Page() {
  return (
    <>
      <Coverage />
      <section className="mt-20" aria-label="Mapa de la venture">
        <VentureN4 data={VENTURE} />
      </section>
    </>
  );
}
