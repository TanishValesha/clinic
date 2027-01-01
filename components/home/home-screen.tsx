"use client";

import { Plus, TriangleAlert, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  CompleteWindow,
  useCompleteWindow,
} from "@/components/appointment/complete-window";
import {
  BookAppointmentWindow,
  type BookingRequest,
} from "@/components/booking/book-appointment-window";
import { ComingUp, FollowUp, WaitingNow } from "@/components/home/home-lists";
import { TodaySummary } from "@/components/home/today-summary";
import { useHome } from "@/components/home/use-home";
import { WeekPanel } from "@/components/home/week-panel";
import { Logo } from "@/components/layout/logo";
import { PageFrame } from "@/components/layout/page-frame";
import { PageIcon } from "@/components/layout/page-icon";
import { PageMessage } from "@/components/layout/page-message";
import { AddPatientWindow } from "@/components/patients/add-patient-window";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useStatusChange } from "@/hooks/use-status-change";
import { useTimeNow, useToday } from "@/hooks/use-today";
import type { Appointment, AppointmentStatus } from "@/lib/appointments";
import { longDay, mediumDay } from "@/lib/days";
import { greeting } from "@/lib/home";
import { describeChange } from "@/lib/visit-status";

/** With the name, because several patients can be waiting. */
const describe = (
  name: string,
  from: AppointmentStatus,
  to: AppointmentStatus
) =>
  to === "COMPLETED"
    ? `${name}, visit completed`
    : describeChange(name, from, to);

function HomeSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading today"
      className="flex flex-col gap-4 px-4 py-6 md:px-7"
    >
      {Array.from({ length: 5 }, (_, row) => (
        <Skeleton key={row} className="h-12 w-full" />
      ))}
    </div>
  );
}

const linkTo = ({ id }: Appointment) => `/appointments/${id}?from=home`;

export function HomeScreen() {
  const today = useToday();
  const now = useTimeNow();
  const [booking, setBooking] = useState<BookingRequest | null>(null);
  const [adding, setAdding] = useState(false);

  const home = useHome(today);
  const { todays, waiting, week } = home;
  const completing = useCompleteWindow();
  const { savingId, saveStatus } = useStatusChange(home.change, describe);

  return (
    <>
      <PageFrame
        action={
          <Button className="h-[42px] pr-[18px]" onClick={() => setBooking({})}>
            <Plus />
            Book appointment
          </Button>
        }
      >
        <div className="flex flex-col gap-[18px] border-b bg-muted px-4 pt-4 pb-3.5 md:gap-[26px] md:px-7 md:pt-6 md:pb-7">
          <div className="flex items-center gap-3">
            <Logo className="md:hidden" />
            <div className="min-w-0 flex-1">
              <h1 className="md:flex md:items-center md:gap-3 min-h-[26px] text-[22px] leading-[26px] font-medium md:min-h-[38px] md:text-[32px] md:leading-[38px]">
                <PageIcon section="home" />
                {now && greeting(now)}
              </h1>
              <p className="min-h-[18px] text-sm leading-[18px] text-muted-foreground md:mt-1 md:min-h-5 md:text-[15px] md:leading-5">
                {today && (
                  <>
                    <span className="md:hidden">{mediumDay(today)}</span>
                    <span className="max-md:hidden">{longDay(today)}</span>
                  </>
                )}
              </p>
            </div>
            <Button
              variant="outline"
              aria-label="Add patient"
              className="max-md:size-11 max-md:px-0 md:h-[42px] md:pr-4 md:pl-[13px]"
              onClick={() => setAdding(true)}
            >
              <UserPlus className="size-[18px] md:hidden" />
              <Plus className="max-md:hidden" />
              <span className="max-md:hidden">Add patient</span>
            </Button>
            <Button
              size="lg"
              aria-label="Book appointment"
              className="gap-[5px] pr-3.5 pl-2.5 font-medium md:hidden"
              onClick={() => setBooking({})}
            >
              <Plus className="size-[18px]" />
              Book
            </Button>
          </div>

          {todays ? (
            <TodaySummary appointments={todays} linkTo={linkTo} />
          ) : (
            !home.failed && <Skeleton className="h-[172px] w-full" />
          )}
        </div>

        {today && now && todays && week ? (
          <div className="flex flex-1 flex-col lg:flex-row">
            <div className="flex min-w-0 flex-col gap-7 px-4 pt-5 pb-7 md:gap-8 md:px-7 md:pt-7 md:pb-9 lg:flex-1 lg:border-r lg:pr-11">
              <WaitingNow
                appointments={waiting}
                arrivals={home.arrivals}
                now={now}
                savingId={savingId}
                linkTo={linkTo}
                onComplete={completing.open}
              />
              <ComingUp
                appointments={todays.filter(
                  ({ status }) => status === "SCHEDULED"
                )}
                savingId={savingId}
                linkTo={linkTo}
                onArrive={(item) => saveStatus(item, "ARRIVED")}
              />
              <FollowUp
                appointments={home.followUps}
                failed={home.followUpsFailed}
                onRetry={home.reload}
                onRebook={({ patient }) => setBooking({ patient })}
              />
            </div>
            <div className="flex min-w-0 flex-col gap-7 px-4 pb-7 md:gap-[52px] md:px-7 md:pb-9 lg:w-[400px] lg:shrink-0 lg:pt-11">
              <WeekPanel
                week={week}
                today={today}
                newPatientsFailed={home.newPatientsFailed}
                onRetry={home.reload}
              />
            </div>
          </div>
        ) : home.failed ? (
          <div role="alert" className="flex flex-1 flex-col">
            <PageMessage
              icon={TriangleAlert}
              title="Appointments couldn’t be loaded"
            >
              <Button
                variant="outline"
                className="border-timeline-completed px-5 font-medium text-brand hover:text-brand max-md:h-11"
                onClick={home.reload}
              >
                Try again
              </Button>
            </PageMessage>
          </div>
        ) : (
          <HomeSkeleton />
        )}
      </PageFrame>

      <CompleteWindow
        {...completing.props}
        savingId={savingId}
        onComplete={(item, remark) => saveStatus(item, "COMPLETED", remark)}
      />
      <BookAppointmentWindow
        request={booking}
        onClose={() => setBooking(null)}
        onBooked={home.reload}
      />
      <AddPatientWindow
        open={adding}
        onClose={() => setAdding(false)}
        onAdded={(patient) => {
          home.reload();
          toast(`${patient.name} added`);
        }}
      />
    </>
  );
}
