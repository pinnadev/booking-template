import type { ReactNode } from "react";

/** Confirms that a save went through, read out by screen readers. The success twin of `ErrorMessage`. */
export function SuccessMessage({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p role="status" className={`alert alert-success alert-soft text-sm ${className}`}>
      {children}
    </p>
  );
}
