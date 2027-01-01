import type { Metadata } from "next";
import { Wizard } from "@/components/Wizard";

export const metadata: Metadata = { title: "Simular una operación" };
export default function Page() {
  return <Wizard />;
}
