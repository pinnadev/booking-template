"use client";

import { useTranslations } from "next-intl";

/** A number chosen by tapping − and +, bounded: easier than a keyboard on a phone and never out of range. */
export function Stepper({
  label,
  value,
  min,
  max,
  onChange,
  labelHidden = false,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  labelHidden?: boolean;
}) {
  const t = useTranslations("common.stepper");
  return (
    <div className="flex items-center justify-between gap-4">
      <span className={labelHidden ? "sr-only" : "font-semibold"}>{label}</span>
      <div className="join" role="group" aria-label={label}>
        <button
          type="button"
          className="btn btn-square join-item"
          disabled={value <= min}
          aria-label={t("decrease", { label })}
          onClick={() => onChange(Math.max(min, value - 1))}
        >
          −
        </button>
        <output
          aria-live="polite"
          className="join-item grid w-12 place-items-center border-y border-base-300 bg-base-100 font-semibold tabular-nums"
        >
          {value}
        </output>
        <button
          type="button"
          className="btn btn-square join-item"
          disabled={value >= max}
          aria-label={t("increase", { label })}
          onClick={() => onChange(Math.min(max, value + 1))}
        >
          +
        </button>
      </div>
    </div>
  );
}
