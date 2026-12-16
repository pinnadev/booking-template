"use client";

import { createContext, useContext, useId, type InputHTMLAttributes, type ReactNode } from "react";
import type { Localized } from "@/domain/localized";

/** Paths the server rejected (`INVALID_INPUT`), so each field can mark itself. */
const InvalidFieldsContext = createContext<string[]>([]);

export function InvalidFieldsProvider({ fields, children }: { fields: string[]; children: ReactNode }) {
  return <InvalidFieldsContext.Provider value={fields}>{children}</InvalidFieldsContext.Provider>;
}

/** True when the server rejected this field or one inside it (`name` matches `name` and `name.fr`). */
export function useIsInvalid(name: string | undefined): boolean {
  const fields = useContext(InvalidFieldsContext);
  return Boolean(name && fields.some((field) => field === name || field.startsWith(`${name}.`)));
}

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "className"> & {
  label: string;
  hint?: string;
  /** Path checked against the server's invalid fields; defaults to `name`. */
  path?: string;
  className?: string;
};

/** A labelled input, marked in red when the server rejected it. */
export function TextField({ label, hint, path, className = "", ...input }: FieldProps) {
  const invalid = useIsInvalid(path ?? input.name);
  const generatedId = useId();
  const id = input.id ?? generatedId;
  const hintId = `${id}-hint`;
  // The hint is a description, not part of the field's name: "Slug", then "Lowercase…".
  return (
    <div className={`fieldset ${className}`}>
      <label htmlFor={id} className="fieldset-legend">
        {label}
      </label>
      <input
        {...input}
        id={id}
        aria-invalid={invalid || undefined}
        aria-describedby={hint ? hintId : undefined}
        className={`input w-full ${invalid ? "input-error" : ""}`}
      />
      {hint && (
        <p id={hintId} className="label text-xs whitespace-normal">
          {hint}
        </p>
      )}
    </div>
  );
}

/** One text written in French and English, side by side on a computer. */
export function LocalizedField({
  label,
  value,
  onChange,
  multiline = false,
  path,
  required = false,
}: {
  label: string;
  value: Localized;
  onChange: (value: Localized) => void;
  multiline?: boolean;
  path?: string;
  required?: boolean;
}) {
  const invalid = useIsInvalid(path);
  const control = (locale: "fr" | "en") => {
    const common = {
      value: value[locale],
      required: required && locale === "fr",
      "aria-label": `${label} (${locale.toUpperCase()})`,
      "aria-invalid": invalid || undefined,
    };
    const prefix = <span className="badge badge-ghost badge-sm shrink-0">{locale.toUpperCase()}</span>;
    return multiline ? (
      <div className="flex flex-col gap-1">
        {prefix}
        <textarea
          {...common}
          rows={2}
          className={`textarea w-full ${invalid ? "textarea-error" : ""}`}
          onChange={(event) => onChange({ ...value, [locale]: event.target.value })}
        />
      </div>
    ) : (
      <label className={`input w-full ${invalid ? "input-error" : ""}`}>
        {prefix}
        <input {...common} onChange={(event) => onChange({ ...value, [locale]: event.target.value })} />
      </label>
    );
  };
  return (
    <fieldset className="fieldset">
      <legend className="fieldset-legend">{label}</legend>
      <div className="grid gap-2 md:grid-cols-2">
        {control("fr")}
        {control("en")}
      </div>
    </fieldset>
  );
}
