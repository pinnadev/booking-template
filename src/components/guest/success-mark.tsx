import { Icon } from "@/components/ui/icon";

/** The check that marks a peak moment of the stay (keys in hand, payment confirmed, departure done). */
export function SuccessMark() {
  return (
    <span className="relative grid size-14 place-items-center" aria-hidden="true">
      <span className="absolute inset-0 rounded-full bg-success/15 blur-md" />
      <span className="animate-success-pop relative grid size-14 place-items-center rounded-full bg-success text-success-content shadow-soft">
        <Icon name="check" className="size-7" />
      </span>
    </span>
  );
}
