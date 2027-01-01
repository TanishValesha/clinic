import { cn } from "@/lib/utils";

/** After the name of a patient who is archived. */
export const ArchivedTag = ({ className }: { className?: string }) => (
  <span
    className={cn(
      "ml-2 inline-block rounded-[6px] bg-status-inactive px-2 py-px align-[1px] text-xs leading-[18px] font-normal tracking-normal whitespace-nowrap text-status-inactive-foreground",
      className
    )}
  >
    Archived
  </span>
);
