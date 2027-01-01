import type { Metadata } from "next";
import { Panel } from "@/components/Panel";

export const metadata: Metadata = { title: "Panel de operaciones" };
export default function Page() {
  return <Panel />;
}
