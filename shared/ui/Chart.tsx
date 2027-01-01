"use client";

import { useEffect, useId, useRef, useState, type PointerEvent } from "react";

export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const o = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return [ref, w] as const;
}

/** Marcas de eje en números limpios (1, 2, 2.5, 5 × 10ⁿ). */
export function ticks(lo: number, hi: number, n: number): number[] {
  const raw = (hi - lo) / Math.max(1, n);
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * p >= raw) ?? 10) * p;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}

export interface Series {
  name: string;
  color: string;
  points: [number, number][];
  
}

interface LineChartProps {
  title: string;
  series: Series[];
  x: { label: string; fmt: (v: number) => string };
  y: { label: string; fmt: (v: number) => string; domain?: [number, number] };
  /** Rellena entre la serie `of` y `to` (o cero) donde la primera es mayor. */
  fill?: { of: number; to?: number; color: string }[];
  refs?: { x: number; label: string }[];
  /** Posición controlada del cursor; si falta, solo aparece al apuntar. */
  marker?: number;
  onPick?: (x: number) => void;
  /** Distribución de densidad bajo la gráfica, alineada al eje x. */
  density?: number[];
  height?: number;
}

const interp = (pts: [number, number][], x: number) => {
  if (!pts.length) return 0;
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++)
    if (x <= pts[i][0]) {
      const [a, b] = [pts[i - 1], pts[i]];
      return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1);
    }
  return pts[pts.length - 1][1];
};

export function LineChart({ title, series, x, y, fill, refs, marker, onPick, density, height = 300 }: LineChartProps) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);
  const xs = series[0].points.map((p) => p[0]);
  const x0 = xs[0];
  const x1 = xs[xs.length - 1];
  const all = series.flatMap((s) => s.points.map((p) => p[1]));
  const [lo, hi] = y.domain ?? [Math.min(0, ...all), Math.max(0, ...all)];
  const pad = (hi - lo || 1) * 0.06;
  const y0 = y.domain ? lo : lo - (lo < 0 ? pad : 0);
  const y1 = y.domain ? hi : hi + pad;
  const L = 58;
  const R = 14;
  const T = refs?.length ? 26 : 12;
  const D = density ? 54 : 0;
  const plotB = height - 26 - D;
  const px = (v: number) => L + ((v - x0) / (x1 - x0 || 1)) * (w - L - R);
  const py = (v: number) => plotB - ((v - y0) / (y1 - y0 || 1)) * (plotB - T);
  const path = (pts: [number, number][]) => pts.map((p, i) => `${i ? "L" : "M"}${px(p[0]).toFixed(1)} ${py(p[1]).toFixed(1)}`).join("");
  const at = hover ?? marker ?? null;
  const pos = (e: PointerEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    return Math.min(x1, Math.max(x0, x0 + ((e.clientX - b.left - L) / (w - L - R)) * (x1 - x0)));
  };
  const maxD = density ? Math.max(...density, 1) : 1;
  const bw = density ? (w - L - R) / density.length : 0;

  return (
    <figure className="m-0">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
        <span className="font-semibold">{title}</span>
        {series.length > 1 && (
          <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm" style={{ color: "var(--mut)" }}>
            {series.map((s) => (
              <span key={s.name} className="inline-flex items-center gap-2">
                <i className="h-[3px] w-4 rounded-full" style={{ background: s.color }} />
                {s.name}
              </span>
            ))}
          </span>
        )}
      </figcaption>
      <p className="mt-0.5 text-sm" style={{ color: "var(--mut)" }}>{y.label}</p>
      <div
        ref={ref}
        className="relative mt-2 select-none"
        style={{ height, touchAction: "pan-y", cursor: onPick ? "ew-resize" : "crosshair" }}
        onPointerMove={(e) => {
          const v = pos(e);
          setHover(v);
          if (onPick && e.buttons) onPick(v);
        }}
        onPointerDown={(e) => {
          setHover(pos(e));
          onPick?.(pos(e));
        }}
        onPointerLeave={() => setHover(null)}
      >
        {w > 0 && (
          <svg width={w} height={height} role="img" aria-label={`${title}. ${series.map((s) => s.name).join(", ")}. Los valores están en la tabla.`}>
            {ticks(y0, y1, 4).map((t) => (
              <g key={t}>
                <line x1={L} x2={w - R} y1={py(t)} y2={py(t)} stroke={t === 0 ? "var(--strong)" : "var(--line)"} />
                <text x={L - 8} y={py(t) + 4} textAnchor="end" className="num" fontSize="11.5" fill="var(--mut)">{y.fmt(t)}</text>
              </g>
            ))}
            {fill?.map((f, i) => {
              const a = series[f.of].points;
              const b = a.map(([vx]) => [vx, f.to === undefined ? 0 : interp(series[f.to].points, vx)] as [number, number]);
              const top = a.map(([vx, vy], k) => [vx, Math.max(vy, b[k][1])] as [number, number]);
              return <path key={i} d={path(top) + path([...b].reverse()).replace("M", "L") + "Z"} fill={f.color} opacity="0.16" />;
            })}
            {refs?.map((r, i) =>
              r.x >= x0 && r.x <= x1 ? (
                <g key={i}>
                  <line x1={px(r.x)} x2={px(r.x)} y1={T - 4} y2={plotB} stroke="var(--mut)" strokeWidth="1.5" strokeDasharray="6 4" />
                  <text x={px(r.x)} y={T - 11} textAnchor={px(r.x) > w - 90 ? "end" : px(r.x) < L + 70 ? "start" : "middle"} fontSize="12" fill="var(--ink)">{r.label}</text>
                </g>
              ) : null,
            )}
            {series.map((s) => (
              <path key={s.name} d={path(s.points)} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            ))}
            {density?.map((d, i) => {
              const h = (d / maxD) * (D - 12);
              return d ? <rect key={i} x={L + i * bw + 1} y={plotB + D - h} width={Math.max(1, bw - 2)} height={h} fill="var(--mut)" opacity="0.55" rx="1" /> : null;
            })}
            {density && <text x={L - 8} y={plotB + D - 2} textAnchor="end" fontSize="11.5" fill="var(--mut)">Frec.</text>}
            {ticks(x0, x1, Math.max(2, Math.floor((w - L) / 72))).map((t) => (
              <text key={t} x={px(t)} y={height - 8} textAnchor={px(t) > w - 26 ? "end" : "middle"} className="num" fontSize="11.5" fill="var(--mut)">{x.fmt(t)}</text>
            ))}
            {at !== null && at >= x0 && at <= x1 && (
              <g>
                <line x1={px(at)} x2={px(at)} y1={T} y2={plotB} stroke="var(--ink)" strokeWidth="1" />
                {series.map((s) => (
                  <circle key={s.name} cx={px(at)} cy={py(interp(s.points, at))} r="5" fill={s.color} stroke="var(--panel)" strokeWidth="2" />
                ))}
              </g>
            )}
          </svg>
        )}
        {hover !== null && w > 0 && (
          <div
            className="pointer-events-none absolute z-10 rounded-md px-3 py-2 text-sm shadow-lg"
            style={{
              background: "var(--tip)", color: "var(--on-tip)", top: T + 4, maxWidth: 230,
              ...(px(hover) > w / 2 ? { right: w - px(hover) + 12 } : { left: px(hover) + 12 }),
            }}
          >
            <div className="opacity-75">{x.label} <span className="num">{x.fmt(hover)}</span></div>
            {series.map((s) => (
              <div key={s.name} className="mt-1 flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2"><i className="h-[3px] w-3 rounded-full" style={{ background: s.color }} />{s.name}</span>
                <b className="num font-medium">{y.fmt(interp(s.points, hover))}</b>
              </div>
            ))}
          </div>
        )}
      </div>
      <p className="text-center text-sm" style={{ color: "var(--mut)" }}>{x.label}</p>
      <details className="mt-2 text-sm">
        <summary className="link w-fit" style={{ color: "var(--mut)" }}>Ver valores en tabla</summary>
        <div className="scroll-x mt-2 max-h-64 overflow-y-auto">
          <table className="tbl" aria-labelledby={id}>
            <caption id={id} className="sr-only">{title}</caption>
            <thead><tr><th>{x.label}</th>{series.map((s) => <th key={s.name} className="r">{s.name}</th>)}</tr></thead>
            <tbody>
              {sample(xs, 11).map((v) => (
                <tr key={v}><td className="num">{x.fmt(v)}</td>{series.map((s) => <td key={s.name} className="num r">{y.fmt(interp(s.points, v))}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

const sample = (a: number[], n: number) =>
  a.length <= n ? a : Array.from({ length: n }, (_, i) => a[Math.round((i * (a.length - 1)) / (n - 1))]);

/** Cuenta valores en `n` cajas iguales entre lo y hi. Lo que queda fuera no se dibuja. */
export function histogram(v: number[], lo: number, hi: number, n: number): number[] {
  const out = new Array<number>(n).fill(0);
  for (const x of v) {
    const i = Math.floor(((x - lo) / (hi - lo)) * n);
    if (i >= 0 && i < n) out[i]++;
  }
  return out;
}
