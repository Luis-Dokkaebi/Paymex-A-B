import type { Metadata } from "next";
import { Portfolio } from "@/components/Portfolio";

export const metadata: Metadata = { title: "Cartera y cobertura natural" };
export default function Page() {
  return <Portfolio />;
}
