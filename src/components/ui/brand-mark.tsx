/** The "GA" square used in every header. Decorative: the name is always written next to it. */
export function BrandMark({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <span
      className={`grid place-items-center rounded-field bg-primary text-xs font-semibold text-primary-content ${size === "sm" ? "size-8" : "size-10"}`}
      aria-hidden="true"
    >
      GA
    </span>
  );
}
