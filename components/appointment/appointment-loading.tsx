import {
  type BackTo,
  DesktopBackLink,
  PhoneTopBar,
} from "@/components/appointment/appointment-header";
import { PageFrame } from "@/components/layout/page-frame";
import { Skeleton } from "@/components/ui/skeleton";

export function AppointmentSkeleton({ backTo }: { backTo: BackTo }) {
  return (
    <>
      <PhoneTopBar backTo={backTo} />
      <div className="flex flex-col gap-3.5 px-4 pt-4 md:border-b md:bg-muted md:px-7 md:pt-3.5 md:pb-[22px]">
        <DesktopBackLink to={backTo} />
        <div
          role="status"
          aria-label="Loading the appointment"
          className="flex items-center gap-4"
        >
          <Skeleton className="size-12 rounded-[14px] md:size-14" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-4 w-56" />
          </div>
        </div>
        <Skeleton className="h-6 w-full max-w-[620px]" />
      </div>
      <div className="flex flex-col gap-4 px-4 py-6 md:px-7">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    </>
  );
}

/** The page before it knows which appointment to show. */
export function AppointmentLoading() {
  return (
    <PageFrame>
      <AppointmentSkeleton backTo="schedule" />
    </PageFrame>
  );
}
