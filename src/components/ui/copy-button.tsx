"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "./icon";

/** Clipboard API, with a fallback for pages served over plain http (a phone on the local network). */
async function writeToClipboard(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const field = Object.assign(document.createElement("textarea"), { value });
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.append(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    return copied;
  }
}

/** Copies `value` to the clipboard and says so for two seconds. */
export function CopyButton({
  value,
  label,
  className = "btn btn-sm",
  compact = false,
}: {
  value: string;
  label: string;
  className?: string;
  /** Icon only (the label stays available to screen readers). */
  compact?: boolean;
}) {
  const t = useTranslations("common");
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  const text = state === "copied" ? t("copied") : state === "failed" ? t("copyFailed") : t("copy");
  return (
    <button
      type="button"
      className={className}
      onClick={async () => setState((await writeToClipboard(value)) ? "copied" : "failed")}
      aria-label={`${t("copy")} ${label}`}
    >
      <Icon name={state === "copied" ? "check" : "copy"} className="size-4" />
      <span aria-live="polite" className={compact ? "sr-only" : undefined}>
        {text}
      </span>
    </button>
  );
}
