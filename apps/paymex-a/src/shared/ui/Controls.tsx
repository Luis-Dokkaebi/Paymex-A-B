"use client";

import { useEffect, useId, useState, type ReactNode } from "react";

const grouped = (v: number, d: number) => new Intl.NumberFormat("es-MX", { maximumFractionDigits: d }).format(v);

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  hint?: ReactNode;
}

/** Campo numérico: solo avisa al padre cuando el valor está dentro del rango. */
export function NumberField({ label, value, onChange, min, max, decimals = 0, prefix, suffix, hint }: NumberFieldProps) {
  const id = useId();
  const [text, setText] = useState(() => grouped(value, decimals));
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (!editing) setText(grouped(value, decimals));
  }, [value, decimals, editing]);
  const n = Number(text.replace(/,/g, ""));
  const bad = text.trim() === "" || !Number.isFinite(n) || n < min || n > max;
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="field" data-bad={bad && editing ? "" : undefined}>
        {prefix && <span className="affix">{prefix}</span>}
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          value={text}
          aria-invalid={bad && editing}
          aria-describedby={bad && editing ? id + "e" : undefined}
          onFocus={() => setEditing(true)}
          onBlur={() => setEditing(false)}
          onChange={(e) => {
            const t = e.target.value.replace(/[^\d.,]/g, "");
            setText(t);
            const v = Number(t.replace(/,/g, ""));
            if (t.trim() && Number.isFinite(v) && v >= min && v <= max) onChange(v);
          }}
        />
        {suffix && <span className="affix">{suffix}</span>}
      </div>
      {bad && editing ? (
        <p id={id + "e"} className="field-error">Entre {grouped(min, decimals)} y {grouped(max, decimals)}.</p>
      ) : (
        hint && <p className="field-hint">{hint}</p>
      )}
    </div>
  );
}

interface SliderProps {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  hint?: ReactNode;
}

export function Slider({ label, value, onChange, min, max, step, format, hint }: SliderProps) {
  const id = useId();
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="field-label">{label}</label>
        <output htmlFor={id} className="num text-sm">{format(value)}</output>
      </div>
      <input
        id={id}
        type="range"
        className="range"
        style={{ ["--fill" as string]: `${fill}%` }}
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

interface SegmentedProps<T extends string | number> {
  label: string;
  hideLabel?: boolean;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
}

export function Segmented<T extends string | number>({ label, hideLabel, value, options, onChange }: SegmentedProps<T>) {
  const name = useId();
  return (
    <fieldset>
      <legend className={hideLabel ? "sr-only" : "field-label"}>{label}</legend>
      <div className="seg">
        {options.map((o) => (
          <label key={String(o.value)} data-on={o.value === value ? "" : undefined}>
            <input type="radio" name={name} className="sr-only" checked={o.value === value} onChange={() => onChange(o.value)} />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
