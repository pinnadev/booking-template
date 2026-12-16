import type { ReactNode } from "react";
import { Icon, type IconName } from "./icon";

/** An empty list says what will appear here and offers the next step, never just "nothing". */
export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: IconName;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-primary/5 text-primary">
        <Icon name={icon} className="size-6" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="font-semibold">{title}</p>
        {body && <p className="max-w-sm text-sm text-muted">{body}</p>}
      </div>
      {action}
    </div>
  );
}
