import { IconStar } from "@/components/ui/icons";

/** Read-only star row. Fractional values round to the nearest star. */
export default function Stars({ value = 0, size = 14, className = "" }) {
  const rounded = Math.round(Number(value) || 0);
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= rounded ? "text-amber-500" : "text-ink/20"}>
          <IconStar width={size} height={size} />
        </span>
      ))}
    </span>
  );
}
