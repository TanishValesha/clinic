"use client";

import { PhoneActionBar } from "@/components/layout/phone-action-bar";
import {
  detailNames,
  detailsStyle,
} from "@/components/profile/profile-details";
import {
  DesktopBackLink,
  PhoneTopBar,
} from "@/components/profile/profile-header";
import {
  PanelRow,
  ProfileColumns,
  ProfileFrame,
} from "@/components/profile/profile-layout";
import { Skeleton } from "@/components/ui/skeleton";
import type { BackLink } from "@/lib/back-links";

/** The size of the visit path with its title. */
export function PathSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading visits"
      className="flex flex-col gap-1 md:gap-1.5 md:pt-3"
    >
      <Skeleton className="my-0.5 h-5 w-48" />
      <div className="flex h-[142px] items-center gap-3 overflow-hidden">
        {Array.from({ length: 10 }, (_, index) => (
          <div
            key={index}
            className="flex flex-1 shrink-0 items-center gap-3 last:flex-none"
          >
            <Skeleton className="size-11 shrink-0 rounded-full" />
            <Skeleton className="h-1 min-w-4 flex-1" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** The two panels and the list, before the appointments have loaded. */
export function VisitsSkeleton() {
  return (
    <>
      <PanelRow>
        <Skeleton className="h-[232px] w-full rounded-[18px]" />
        <Skeleton className="h-[232px] w-full rounded-[18px]" />
      </PanelRow>
      <section aria-label="Appointments" className="flex flex-col gap-2">
        <div className="flex flex-col gap-2 md:h-[38px] md:justify-center">
          <h2 className="text-lg leading-6 font-medium">Appointments</h2>
          <Skeleton className="h-11 w-72 rounded-lg md:hidden" />
        </div>
        <div>
          {[1, 2, 3, 4, 5].map((row) => (
            <div
              key={row}
              className="flex h-[66px] items-center gap-3 border-b border-row-border md:gap-4"
            >
              <Skeleton className="h-9 w-[74px] md:w-23" />
              <Skeleton className="h-10 w-[3px]" />
              <Skeleton className="h-4 w-40" />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

/** The profile before the patient has loaded, with everything in its place. */
export function ProfileSkeleton({
  back,
}: {
  /** Left out while it isn't known yet. */
  back?: BackLink;
}) {
  return (
    <>
      <p role="status" className="sr-only">
        Loading the patient
      </p>
      <PhoneTopBar back={back}>
        <Skeleton className="size-11 rounded-lg" />
      </PhoneTopBar>

      <div className="flex flex-col gap-[18px] border-b bg-muted px-4 pt-4 pb-2.5 md:gap-3.5 md:px-7 md:py-3.5">
        <DesktopBackLink back={back} />
        <div className="flex h-[74px] items-center gap-3.5 md:h-21 md:gap-[18px]">
          <Skeleton className="size-15 rounded-[18px] md:size-18 md:rounded-[20px]" />
          <div className="flex flex-1 flex-col gap-2.5">
            <Skeleton className="h-6 w-44 md:h-7" />
            <Skeleton className="h-4 w-56" />
          </div>
          <div className="flex gap-2 max-md:hidden">
            <Skeleton className="h-11 w-32 rounded-lg" />
            <Skeleton className="h-11 w-20 rounded-lg" />
            <Skeleton className="size-11 rounded-lg" />
          </div>
        </div>
        <PathSkeleton />
      </div>

      <ProfileColumns
        main={<VisitsSkeleton />}
        aside={
          <section aria-label="Details" className="flex flex-col gap-3.5">
            <h2 className="text-lg leading-6 font-medium">Details</h2>
            <dl className={detailsStyle}>
              {detailNames.map((name) => (
                <div key={name} className="contents">
                  <dt className="text-sm leading-5 text-muted-foreground">
                    {name}
                  </dt>
                  <dd>
                    <Skeleton className="my-0.5 h-4 w-28" />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        }
      />

      <PhoneActionBar>
        <Skeleton className="h-11 flex-1 rounded-lg" />
        <Skeleton className="h-11 flex-1 rounded-lg" />
        <Skeleton className="h-11 flex-1 rounded-lg" />
      </PhoneActionBar>
    </>
  );
}

/** Before the page even knows which patient it is for. */
export const ProfilePageSkeleton = () => (
  <ProfileFrame onBook={() => {}}>
    <ProfileSkeleton />
  </ProfileFrame>
);
