import { useId, useState, type ReactNode } from 'react';
import { Icon } from './Icon';

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: ReactNode; error?: string | undefined; children: ReactNode; htmlFor: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-text/90">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-faint">{hint}</p>}
      {error && (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

const inputClass =
  'min-h-12 w-full rounded-2xl border border-line-strong bg-bg/60 px-4 text-text placeholder:text-faint outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/30';

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  error,
  maxLength,
  autoComplete = 'off',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: ReactNode;
  error?: string | undefined;
  maxLength?: number;
  autoComplete?: string;
}) {
  const id = useId();
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id}>
      <input
        id={id}
        className={inputClass}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

/** Numeric input that allows an empty value (null) – missing data is never coerced to 0. */
/* ───────────── Numbers ───────────── */

const fmtNum = (v: number) => String(v).replace('.', ',');

/**
 * Parses what the user typed. Pure and tolerant: "," and "." both work as
 * decimal separator; nothing is clamped – out-of-range input is reported, so
 * typing "1" on the way to "17" never turns into the minimum.
 */
export function parseNumberText(raw: string, min: number, max: number, decimals = 0): { value: number | null; error: string | null } {
  const t = raw.trim().replace(',', '.');
  if (t === '') return { value: null, error: null };
  const ok = decimals > 0 ? /^\d+(\.\d*)?$/.test(t) || /^\.\d+$/.test(t) : /^\d+$/.test(t);
  if (!ok) return { value: null, error: decimals > 0 ? 'Bitte eine Zahl eingeben (z. B. 2,5).' : 'Bitte eine ganze Zahl eingeben.' };
  const f = 10 ** decimals;
  const v = Math.round(Number(t) * f) / f;
  if (v < min || v > max) return { value: null, error: `Bitte einen Wert von ${fmtNum(min)} bis ${fmtNum(max)} eingeben.` };
  return { value: v, error: null };
}

export const formatNumberText = (v: number | null) => (v === null ? '' : fmtNum(v));

/**
 * Keeps the typed text locally and reports valid values (or null) upwards.
 * External value changes (e.g. +/− buttons) replace the text.
 */
export function useNumberText(value: number | null, onChange: (v: number | null) => void, min: number, max: number, decimals = 0) {
  const [text, setText] = useState(() => formatNumberText(value));
  const [seen, setSeen] = useState(value);
  const [focused, setFocused] = useState(false);
  if (value !== seen) {
    // Derived state: adopt values that did not come from typing in this field.
    setSeen(value);
    if (parseNumberText(text, min, max, decimals).value !== value) setText(formatNumberText(value));
  }
  const parsed = parseNumberText(text, min, max, decimals);
  return {
    text,
    /** Shown only after leaving the field, never while typing. */
    error: focused ? null : parsed.error,
    inputProps: {
      type: 'text' as const,
      inputMode: decimals > 0 ? ('decimal' as const) : ('numeric' as const),
      autoComplete: 'off',
      value: text,
      'aria-invalid': !focused && parsed.error !== null ? true : undefined,
      onFocus: () => setFocused(true),
      onBlur: () => setFocused(false),
      onChange: (e: { target: { value: string } }) => {
        const raw = e.target.value;
        setText(raw);
        const p = parseNumberText(raw, min, max, decimals);
        // Invalid or incomplete input counts as "nicht angegeben" until it is valid.
        onChange(p.error === null ? p.value : null);
      },
    },
  };
}

export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  unit,
  hint,
  placeholder = '–',
  decimals = 0,
}: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  min: number;
  max: number;
  unit?: string;
  hint?: ReactNode;
  placeholder?: string;
  /** Allowed decimal places (e.g. 1 for kg, 2 for km). */
  decimals?: number;
}) {
  const id = useId();
  const num = useNumberText(value, onChange, min, max, decimals);
  return (
    <Field label={label} hint={hint} htmlFor={id} error={num.error ?? undefined}>
      <div className="relative">
        <input id={id} className={`${inputClass} ${unit ? 'pr-16' : ''}`} placeholder={placeholder} {...num.inputProps} />
        {unit && <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-faint">{unit}</span>}
      </div>
    </Field>
  );
}

/** Stepper for small required integers (e.g. sessions per week). */
export function Stepper({ label, value, onChange, min, max, unit, step = 1 }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; unit?: string; step?: number }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className="text-sm font-medium text-text/90">
        {label}
      </span>
      <div className="flex items-center gap-2" role="group" aria-labelledby={id}>
        <button
          type="button"
          className="size-12 rounded-2xl border border-line-strong bg-bg/60 text-xl text-muted transition hover:text-text active:scale-95 disabled:opacity-30"
          onClick={() => onChange(Math.max(min, value - step))}
          disabled={value <= min}
          aria-label={`${label} verringern`}
        >
          −
        </button>
        <output className="min-w-24 flex-1 text-center" aria-live="polite">
          <span className="px-display text-3xl">{value}</span>
          {unit && <span className="ml-1.5 text-sm text-muted">{unit}</span>}
        </output>
        <button
          type="button"
          className="size-12 rounded-2xl border border-line-strong bg-bg/60 text-xl text-muted transition hover:text-text active:scale-95 disabled:opacity-30"
          onClick={() => onChange(Math.min(max, value + step))}
          disabled={value >= max}
          aria-label={`${label} erhöhen`}
        >
          +
        </button>
      </div>
    </div>
  );
}

export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: readonly { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      // More than four options wrap into rows of three on phones instead of squeezing.
      className={`grid gap-1 rounded-2xl border border-line bg-bg/60 p-1 ${options.length > 4 ? 'grid-cols-3 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none' : 'auto-cols-fr grid-flow-col'}`}
    >
      {options.map((o) => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.id)}
            className={`min-h-11 rounded-xl px-2 text-sm font-semibold transition ${active ? 'bg-accent text-accent-ink shadow-[0_6px_20px_-8px_var(--px-glow)]' : 'text-muted hover:text-text'}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function ChipGroup<T extends string>({ label, options, selected, onToggle }: { label: string; options: readonly { id: T; label: string }[]; selected: readonly T[]; onToggle: (id: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-text/90">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = selected.includes(o.id);
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(o.id)}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm transition active:scale-95 ${on ? 'border-accent bg-accent/15 text-text' : 'border-line-strong bg-bg/50 text-muted hover:text-text'}`}
            >
              {on && <Icon name="check" size={16} />}
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Switch({ label, description, checked, onChange }: { label: string; description?: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <label htmlFor={id} className="text-sm font-medium text-text/90">
          {label}
        </label>
        {description && <p className="text-xs text-faint">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-8 w-14 shrink-0 rounded-full transition ${checked ? 'bg-accent' : 'bg-surface-2 ring-1 ring-line-strong'}`}
      >
        <span className={`absolute top-1 size-6 rounded-full bg-white shadow transition-all ${checked ? 'left-7' : 'left-1'}`} />
      </button>
    </div>
  );
}

export function toggleIn<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}
