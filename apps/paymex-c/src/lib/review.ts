export interface Coverage {
  exceptions: number;
  expected: number;
  n: number;
  pValue: number;
}

export interface Review {
  detected: boolean;
  baseline: Coverage;
  recent: Coverage;
  proposal: null | {
    change: string;
    before: Coverage & { error: number };
    after: Coverage & { error: number };
    invariants: { name: string; ok: boolean }[];
    /** SHA-256 de la propuesta y su evidencia. */
    fingerprint: string;
  };
}
