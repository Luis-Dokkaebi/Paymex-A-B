"use client";

import { useEffect, useId, useState } from "react";
import { fmt } from "@/shared/quant/format";
import type { Maybe } from "@/lib/unit";

interface Props {
  label: string;
  value: Maybe;
  onChange: (v: Maybe) => void;
  max?: number;
  prefix?: string;
  suffix?: string;
  integer?: boolean;
  placeholder?: string;
  hint?: string;
}

const show = (v: Maybe) => (v === null ? "" : fmt(v, Number.isInteger(v) ? 0 : 2));

/** Número opcional: vacío significa «Por medir» y nunca se convierte en cero. */
export function MaybeField({ label, value, onChange, max = 1e9, prefix, suffix, integer, placeholder = "Por medir", hint }: Props) {
  const id = useId();
  const [text, setText] = useState(() => show(value));
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (!editing) setText(show(value));
  }, [value, editing]);
  const parse = (t: string) => Number(t.replace(/,/g, ""));
  const valid = (n: number) => Number.isFinite(n) && n >= 0 && n <= max && (!integer || Number.isInteger(n));
  const bad = editing && text.trim() !== "" && !valid(parse(text));
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="field" data-bad={bad ? "" : undefined}>
        {prefix && <span className="affix">{prefix}</span>}
        <input
          id={id} inputMode={integer ? "numeric" : "decimal"} autoComplete="off" value={text} placeholder={placeholder}
          aria-invalid={bad} aria-describedby={bad || hint ? id + "h" : undefined}
          onFocus={() => setEditing(true)} onBlur={() => setEditing(false)}
          onChange={(e) => {
            const t = e.target.value.replace(/[^\d.,]/g, "");
            setText(t);
            if (!t.trim()) onChange(null);
            else if (valid(parse(t))) onChange(parse(t));
          }}
        />
        {suffix && <span className="affix">{suffix}</span>}
      </div>
      {bad ? <p id={id + "h"} className="field-error">Usa un número {integer ? "entero " : ""}de 0 a {fmt(max)}.</p> : hint && <p id={id + "h"} className="field-hint">{hint}</p>}
    </div>
  );
}
