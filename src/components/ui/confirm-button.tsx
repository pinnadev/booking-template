"use client";

import { useTranslations } from "next-intl";
import { useId, useRef, type ReactNode } from "react";

/**
 * A button that asks before doing something hard to undo (cancel, delete, replace a link).
 * Native `<dialog>`: Escape, the backdrop and the cancel button all close it.
 */
export function ConfirmButton({
  label,
  title,
  body,
  confirmLabel,
  onConfirm,
  disabled = false,
  danger = false,
  className = "btn btn-sm",
  children,
}: {
  label: string;
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  disabled?: boolean;
  danger?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const t = useTranslations("common");
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button type="button" className={className} disabled={disabled} onClick={() => dialog.current?.showModal()}>
        {children ?? label}
      </button>
      <dialog ref={dialog} className="modal modal-bottom sm:modal-middle" aria-labelledby={titleId}>
        <div className="modal-box flex flex-col gap-4">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          <p className="text-sm text-muted">{body}</p>
          <div className="modal-action mt-0">
            <form method="dialog">
              <button className="btn">{t("cancel")}</button>
            </form>
            <button
              type="button"
              className={`btn ${danger ? "btn-error" : "btn-primary"}`}
              onClick={() => {
                dialog.current?.close();
                onConfirm();
              }}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button tabIndex={-1}>{t("cancel")}</button>
        </form>
      </dialog>
    </>
  );
}
