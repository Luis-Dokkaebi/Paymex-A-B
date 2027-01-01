import type { Metadata } from "next";
import { Agents } from "@/components/Agents";

export const metadata: Metadata = { title: "Agentes y ciberdefensa" };
export default function Page() {
  return <Agents />;
}
