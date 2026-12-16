"use client";

import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { Icon } from "./icon";

/**
 * Edits an ordered list: each item in its own box, with buttons to move it and remove it,
 * and a button to add one at the end. The parent owns the state.
 *
 * With `summary`, items are folded to one line (title, thumbnail…) and open one at a
 * time on demand, so a long list stays readable. A new item opens straight away, and
 * an item the server rejected (`isInvalid`) shows open.
 */
export function ListEditor<T>({
  items,
  onChange,
  createItem,
  addLabel,
  itemLabel,
  renderItem,
  summary,
  isInvalid,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  createItem: () => T;
  addLabel: string;
  /** Accessible name of item `index` (for the move and remove buttons). */
  itemLabel: (index: number) => string;
  renderItem: (item: T, update: (item: T) => void, index: number) => ReactNode;
  summary?: (item: T, index: number) => ReactNode;
  isInvalid?: (index: number) => boolean;
}) {
  const t = useTranslations("common.list");
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const move = (from: number, to: number) => {
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
    if (openIndex === from) setOpenIndex(to);
    else if (openIndex === to) setOpenIndex(from);
  };
  const remove = (index: number) => {
    onChange(items.filter((_, i) => i !== index));
    if (openIndex === index) setOpenIndex(null);
    else if (openIndex !== null && openIndex > index) setOpenIndex(openIndex - 1);
  };
  const add = () => {
    onChange([...items, createItem()]);
    setOpenIndex(items.length);
  };

  return (
    <div className="flex flex-col gap-2">
      {items.map((item, index) => {
        const invalid = isInvalid?.(index) ?? false;
        const open = !summary || openIndex === index || invalid;
        const update = (updated: T) => onChange(items.map((current, i) => (i === index ? updated : current)));
        return (
          <div
            key={index}
            className={`flex gap-2 rounded-field border bg-base-100 p-3 ${invalid ? "border-error" : "border-base-300"}`}
          >
            <span className="mt-2 w-6 shrink-0 text-center text-sm font-semibold text-muted tabular-nums">
              {index + 1}
            </span>
            <div className="min-w-0 flex-1">
              {summary && (
                <button
                  type="button"
                  className="flex min-h-9 w-full items-center gap-3 text-left"
                  aria-expanded={open}
                  onClick={() => setOpenIndex(open && !invalid ? null : index)}
                >
                  <span className="min-w-0 flex-1">{summary(item, index)}</span>
                  <Icon
                    name="chevronRight"
                    className={`size-4 text-muted transition-transform ${open ? "rotate-90" : ""}`}
                  />
                </button>
              )}
              {open && (
                <div className={summary ? "mt-3 border-t border-base-300 pt-1" : ""}>
                  {renderItem(item, update, index)}
                </div>
              )}
            </div>
            <div className={`flex shrink-0 gap-1 ${open ? "flex-col" : "items-start"}`}>
              <button
                type="button"
                className="btn btn-square btn-ghost btn-sm"
                disabled={index === 0}
                aria-label={t("moveUp", { item: itemLabel(index) })}
                onClick={() => move(index, index - 1)}
              >
                <Icon name="arrowUp" className="size-4" />
              </button>
              <button
                type="button"
                className="btn btn-square btn-ghost btn-sm"
                disabled={index === items.length - 1}
                aria-label={t("moveDown", { item: itemLabel(index) })}
                onClick={() => move(index, index + 1)}
              >
                <Icon name="arrowDown" className="size-4" />
              </button>
              <button
                type="button"
                className="btn btn-square btn-ghost btn-sm text-error"
                aria-label={t("remove", { item: itemLabel(index) })}
                onClick={() => remove(index)}
              >
                <Icon name="trash" className="size-4" />
              </button>
            </div>
          </div>
        );
      })}
      <button type="button" className="btn btn-outline btn-sm mt-1 w-fit" onClick={add}>
        <Icon name="plus" className="size-4" />
        {addLabel}
      </button>
    </div>
  );
}
