import { cn } from "@/lib/utils";

/** Stand-in until the clinic's original logo file is added. */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand text-xl font-medium text-brand-foreground md:size-[38px]",
        className
      )}
    >
      G
    </span>
  );
}
