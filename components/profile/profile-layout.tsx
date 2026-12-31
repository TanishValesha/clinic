import { Plus } from "lucide-react";

import { PageFrame } from "@/components/layout/page-frame";
import { Button } from "@/components/ui/button";

/** The page around the profile, the same while it loads. */
export function ProfileFrame({
  onBook,
  children,
}: {
  /** Left out when there is no patient to book. */
  onBook?: () => void;
  children: React.ReactNode;
}) {
  return (
    <PageFrame
      action={
        onBook && (
          <Button className="h-[42px] pr-[18px]" onClick={onBook}>
            <Plus />
            Book appointment
          </Button>
        )
      }
    >
      {children}
    </PageFrame>
  );
}

/** Two columns on wide screens, otherwise one below the other. */
export function ProfileColumns({
  main,
  aside,
}: {
  main: React.ReactNode;
  aside: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col gap-[30px] px-4 pt-4 pb-[97px] md:gap-8 md:px-7 md:pt-7 md:pb-8 lg:flex-row lg:gap-0 lg:p-0">
      <div className="flex min-w-0 flex-col gap-[30px] md:gap-8 lg:flex-1 lg:border-r lg:px-7 lg:pt-7 lg:pb-8">
        {main}
      </div>
      <div className="flex min-w-0 flex-col gap-[30px] md:gap-10 lg:w-[380px] lg:shrink-0 lg:px-7 lg:pt-7 lg:pb-8">
        {aside}
      </div>
    </div>
  );
}

/** Next to each other when there is room. The next visit is first on phones. */
export function PanelRow({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:gap-4">{children}</div>
  );
}
