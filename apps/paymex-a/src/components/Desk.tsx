"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { DEMO_MARKET, type Market } from "@/shared/quant/fx";
import { DEFAULT_POLICY, type Policy } from "@/shared/quant/hedge";
import type { OperationInput } from "@/shared/quant/validate";

interface DeskState {
  op: OperationInput;
  setOp: (p: Partial<OperationInput>) => void;
  market: Market;
  setMarket: (p: Partial<Market>) => void;
  policy: Policy;
  setPolicy: (p: Partial<Policy>) => void;
}
const Ctx = createContext<DeskState | null>(null);

/** Operación, mercado y política viven aquí para que las pantallas compartan los mismos supuestos. */
export function Desk({ children }: { children: ReactNode }) {
  const [op, setOp] = useState<OperationInput>({ side: "exportador", currency: "USD", amount: 1_000_000, days: 60, ref: DEMO_MARKET.spot, coverage: 1 });
  const [m, setM] = useState({ rLocal: DEMO_MARKET.rLocal, rForeign: DEMO_MARKET.rForeign, vol: DEMO_MARKET.vol });
  const [policy, setP] = useState(DEFAULT_POLICY);
  const value = useMemo<DeskState>(
    () => ({
      op,
      setOp: (p) => setOp((o) => ({ ...o, ...p })),
      market: { ...m, spot: op.ref },
      setMarket: (p) => setM((o) => ({ ...o, ...p })),
      policy,
      setPolicy: (p) => setP((o) => ({ ...o, ...p })),
    }),
    [op, m, policy],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDesk() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useDesk necesita <Desk>");
  return c;
}
