import type { Side } from "./fx";

export interface Operation {
  id: string;
  name: string;
  side: Side;
  currency: string;
  amount: number;
  /** Días para la liquidación. */
  days: number;
  ref: number;
}

export interface Bucket {
  label: string;
  receivable: number;
  payable: number;
  /** Compensación natural posible dentro del mismo plazo y divisa. */
  netted: number;
  net: number;
}

const EDGES = [30, 60, 90] as const;

/** Compensa cobros y pagos solo si comparten divisa y ventana de liquidación. */
export function netExposure(ops: Operation[], currency = "USD") {
  const mine = ops.filter((o) => o.currency === currency);
  const buckets: Bucket[] = EDGES.map((hi, i) => {
    const lo = i ? EDGES[i - 1] : 0;
    const inside = mine.filter((o) => (o.days > lo || (i === 0 && o.days >= 0)) && (o.days <= hi || i === EDGES.length - 1));
    const receivable = inside.filter((o) => o.side === "exportador").reduce((a, o) => a + o.amount, 0);
    const payable = inside.filter((o) => o.side === "importador").reduce((a, o) => a + o.amount, 0);
    return { label: `${lo ? lo + 1 : 0}–${hi} días`, receivable, payable, netted: Math.min(receivable, payable), net: receivable - payable };
  });
  return {
    buckets,
    gross: buckets.reduce((a, b) => a + b.receivable + b.payable, 0),
    residual: buckets.reduce((a, b) => a + Math.abs(b.net), 0),
    netted: buckets.reduce((a, b) => a + b.netted, 0),
  };
}
