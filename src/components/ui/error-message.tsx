"use client";

import { useTranslations } from "next-intl";

const KNOWN_CODES = [
  "NETWORK_ERROR",
  "NOT_FOUND",
  "INVALID_INPUT",
  "UNAUTHENTICATED",
  "DUPLICATE_REFERENCE",
  "DUPLICATE_SLUG",
  "DUPLICATE_EMAIL",
  "WRONG_PASSWORD",
  "CANNOT_DELETE_SELF",
  "LAST_ADMIN",
  "INVALID_ORDER",
  "RATE_LIMITED",
] as const;
type KnownCode = (typeof KNOWN_CODES)[number];

const isKnown = (code: string): code is KnownCode => (KNOWN_CODES as readonly string[]).includes(code);

/** Translates a server error code (`extensions.code`) into a sentence. Renders nothing without a code. */
export function ErrorMessage({ code, className = "" }: { code: string | null; className?: string }) {
  const t = useTranslations("common.errors");
  if (!code) return null;
  return (
    <p role="alert" className={`alert alert-error alert-soft text-sm ${className}`}>
      {t(isKnown(code) ? code : "UNKNOWN")}
    </p>
  );
}
