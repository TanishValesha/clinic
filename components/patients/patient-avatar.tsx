import { initials } from "@/lib/patients";
import { cn } from "@/lib/utils";

/** The patient's initials. Set the size, corners and text size where it's used. */
export function PatientAvatar({
  name,
  className,
}: {
  name: string;
  className: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center bg-accent font-medium",
        className
      )}
    >
      {initials(name)}
    </span>
  );
}
