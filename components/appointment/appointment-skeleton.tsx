"use client";

import { AppointmentColumns } from "@/components/appointment/appointment-columns";
import {
  DesktopBackLink,
  PhoneTopBar,
} from "@/components/appointment/appointment-header";
import {
  HealthAlerts,
  PastVisits,
  PatientDetails,
} from "@/components/appointment/patient-panel";
import { PhoneActionBar } from "@/components/layout/phone-action-bar";
import { Skeleton } from "@/components/ui/skeleton";
import type { BackLink } from "@/lib/back-links";

const loading = { data: null, error: null, retry: () => {} };

/** The three steps of the visit. */
function ProgressSkeleton() {
  return (
    <div className="flex max-w-[620px] items-center gap-[9px] md:pt-1.5">
      <Skeleton className="size-6 shrink-0 rounded-full" />
      <Skeleton className="h-0.5 flex-1" />
      <Skeleton className="size-6 shrink-0 rounded-full" />
      <Skeleton className="h-0.5 flex-1" />
      <Skeleton className="size-6 shrink-0 rounded-full" />
      <Skeleton className="h-4 w-[70px]" />
    </div>
  );
}

/**
 * The appointment page before it has loaded, with everything the size it will
 * be, so that nothing moves. Keep it in step with `AppointmentHeader`.
 */
export function AppointmentSkeleton({
  backTo,
}: {
  /** Left out while it isn't known yet. */
  backTo?: BackLink;
}) {
  return (
    <>
      <p role="status" className="sr-only">
        Loading the appointment
      </p>

      <div className="flex flex-col gap-3.5 border-b bg-muted px-7 pt-3.5 pb-[22px] max-md:hidden">
        <DesktopBackLink to={backTo} />
        <div className="flex items-center gap-4">
          <Skeleton className="size-14 rounded-[14px]" />
          <div className="flex-1">
            <div className="flex h-9 items-center gap-2.5">
              <Skeleton className="h-7 w-44" />
              <Skeleton className="h-6 w-[68px]" />
            </div>
            <div className="flex h-5 items-center">
              <Skeleton className="h-4 w-72" />
            </div>
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-11 w-[81px] rounded-lg" />
            <Skeleton className="size-11 rounded-lg" />
            <Skeleton className="h-11 w-[140px] rounded-lg" />
          </div>
        </div>
        <ProgressSkeleton />
      </div>

      <div className="md:hidden">
        <PhoneTopBar backTo={backTo}>
          <Skeleton className="size-11 rounded-lg" />
        </PhoneTopBar>
        <div className="flex flex-col gap-4 px-4 pt-4">
          <div className="flex h-12 items-center gap-3">
            <Skeleton className="size-12 rounded-[14px]" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-3.5 w-24" />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex h-5 items-center">
              <Skeleton className="h-4 w-56" />
            </div>
            <Skeleton className="h-6 w-[68px]" />
          </div>
          <ProgressSkeleton />
        </div>
      </div>

      <AppointmentColumns
        main={
          <>
            <section aria-label="Treatments" className="flex flex-col gap-3.5">
              <h2 className="text-[17px] leading-6 font-medium">Treatments</h2>
              <div className="flex flex-col gap-1.5">
                <span className="text-sm leading-5 text-body-soft">
                  Add treatments
                </span>
                <Skeleton className="h-11 rounded-lg" />
              </div>
              <Skeleton className="h-[103px] rounded-[12px]" />
            </section>
            <section
              aria-label="Appointment notes"
              className="flex flex-col gap-2.5"
            >
              <h2 className="text-[17px] leading-6 font-medium">
                Appointment notes
              </h2>
              <Skeleton className="h-24 rounded-lg" />
            </section>
          </>
        }
        aside={
          <>
            <HealthAlerts patient={loading} className="max-lg:-order-1" />
            <PatientDetails patient={loading} />
            <PastVisits visits={loading} />
          </>
        }
      />

      <PhoneActionBar>
        <Skeleton className="h-11 w-31 rounded-lg" />
        <Skeleton className="h-11 flex-1 rounded-lg" />
      </PhoneActionBar>
    </>
  );
}
