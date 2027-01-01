import type { LucideIcon } from "lucide-react";

/** In the middle of a page that has nothing to list. */
export function PageMessage({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-[72px] text-center">
      <span
        aria-hidden="true"
        className="flex size-14 items-center justify-center rounded-[16px] bg-surface-tint text-brand"
      >
        <Icon className="size-[26px]" />
      </span>
      <p className="text-lg leading-6 font-medium">{title}</p>
      {children}
    </div>
  );
}
