"use client";

import { Plus, Undo2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  BookAppointmentWindow,
  type Booked,
  type BookingRequest,
} from "@/components/booking/book-appointment-window";
import { Logo } from "@/components/layout/logo";
import { PageFrame } from "@/components/layout/page-frame";
import { AppointmentList } from "@/components/schedule/appointment-list";
import { DayDial } from "@/components/schedule/day-dial";
import { useSchedule } from "@/components/schedule/use-schedule";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToday } from "@/hooks/use-today";
import { type Appointment, isCancelled } from "@/lib/appointments";
import { dayOfMonth, longDay, shortDay, shortMonth } from "@/lib/days";
import { formatTime } from "@/lib/times";

function summarise(appointments: Appointment[]) {
  const cancelled = appointments.filter(isCancelled).length;
  const active = appointments.length - cancelled;

  return [
    active > 0 && `${active} ${active === 1 ? "appointment" : "appointments"}`,
    cancelled > 0 && `${cancelled} cancelled`,
  ]
    .filter(Boolean)
    .join(", ");
}

function Message({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3.5 px-6 py-[72px] text-center md:rounded-2xl md:bg-muted">
      <p className="font-medium md:text-[17px]">{title}</p>
      {children}
    </div>
  );
}

function LoadingRows() {
  return (
    <div role="status" aria-label="Loading appointments">
      {Array.from({ length: 6 }, (_, row) => (
        <div
          key={row}
          className="flex h-[65px] items-center gap-3 border-b border-row-border px-4 md:h-[67px] md:gap-4 md:px-1"
        >
          <Skeleton className="h-5 w-11 md:w-[72px]" />
          <Skeleton className="h-4 w-40" />
        </div>
      ))}
    </div>
  );
}

export function ScheduleScreen() {
  const today = useToday();
  // Null follows today, also past midnight
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const day = pickedDay ?? today;
  const isToday = day === today;
  const [booking, setBooking] = useState<BookingRequest | null>(null);

  const { days, failed, reload } = useSchedule(day);
  const appointments = day && !failed ? days[day] : undefined;

  function selectDay(next: string | null) {
    setPickedDay(next === today ? null : next);
    window.scrollTo({ top: 0 });
  }

  const book = () => setBooking({ day });

  function handleBooked({ patientName, date, time }: Booked) {
    selectDay(date);
    reload();
    toast(
      `${patientName} booked, ${dayOfMonth(date)} ${shortMonth(date)} at ${formatTime(time)}`
    );
  }

  let list: React.ReactNode;
  if (failed) {
    list = (
      <Message title="Appointments couldn’t be loaded">
        <Button variant="outline" className="max-md:h-11" onClick={reload}>
          Try again
        </Button>
      </Message>
    );
  } else if (!appointments) {
    list = <LoadingRows />;
  } else if (appointments.length === 0) {
    list = (
      <Message title="No bookings on this day">
        {day && today && day >= today && (
          <Button
            variant="outline"
            className="px-4 max-md:hidden"
            onClick={book}
          >
            Book appointment
          </Button>
        )}
      </Message>
    );
  } else {
    list = <AppointmentList appointments={appointments} />;
  }

  return (
    <>
      <PageFrame
        action={
          <Button className="h-[42px] pr-[18px]" onClick={book}>
            <Plus />
            Book appointment
          </Button>
        }
      >
        {/* Stays in view on phones, unless the phone is on its side */}
        <div className="top-0 z-10 border-b bg-muted md:contents [@media(min-height:560px)]:sticky">
          <div className="flex items-center gap-3 px-4 pt-4 pb-3 md:border-b md:bg-muted md:px-7 md:py-[22px]">
            <Logo className="md:hidden" />

            <div className="flex min-w-0 flex-1 flex-col md:gap-1">
              <div className="flex flex-wrap items-center gap-x-2 md:min-h-[38px] md:gap-x-3.5 md:gap-y-1.5">
                <h1
                  aria-live="polite"
                  className="text-[21px] leading-[26px] font-medium whitespace-nowrap md:text-[32px] md:leading-[38px]"
                >
                  {day ? (
                    <>
                      <span className="md:hidden">{shortDay(day)}</span>
                      <span className="max-md:hidden">{longDay(day)}</span>
                    </>
                  ) : (
                    <>
                      <span className="sr-only">Schedule</span>
                      <Skeleton className="h-[26px] w-28 md:h-[38px] md:w-80" />
                    </>
                  )}
                </h1>
                {day && isToday && (
                  <span className="rounded-[7px] bg-accent px-2 py-px text-[13px] leading-5 font-medium text-accent-foreground md:rounded-[9px] md:px-3 md:py-[3px] md:text-[15px] md:leading-[22px]">
                    Today
                  </span>
                )}
                {!isToday && (
                  <Button
                    variant="outline"
                    className="h-9 text-brand hover:text-brand max-md:hidden"
                    onClick={() => selectDay(null)}
                  >
                    Back to today
                  </Button>
                )}
              </div>
              <p className="min-h-[18px] text-[13px] leading-[18px] text-muted-foreground md:min-h-5 md:text-[15px] md:leading-5">
                {appointments && summarise(appointments)}
              </p>
            </div>

            <Button
              size="lg"
              className="gap-[5px] pr-3.5 pl-2.5 font-medium md:hidden"
              onClick={book}
            >
              <Plus className="size-[18px]" />
              Book
            </Button>
          </div>

          <div className="pb-3 md:px-7 md:pt-6 md:pb-3.5">
            {day && today ? (
              <DayDial
                value={day}
                today={today}
                hasBookings={(date) =>
                  days[date]?.some((appointment) => !isCancelled(appointment))
                }
                onChange={selectDay}
              />
            ) : (
              <div className="h-[162px] md:h-[140px]" />
            )}
          </div>
        </div>

        <section
          aria-label="Appointments"
          className={isToday ? "md:px-7 md:pb-6" : "pb-[78px] md:px-7 md:pb-6"}
        >
          {list}
        </section>

        {!isToday && (
          <div className="pointer-events-none fixed inset-x-0 bottom-[calc(71px+max(14px,env(safe-area-inset-bottom)))] z-10 flex justify-center md:hidden">
            <Button
              variant="outline"
              className="pointer-events-auto h-[46px] rounded-full border-chart-2/70 pr-5 pl-4 font-medium text-brand shadow-[0_6px_20px] shadow-primary/18 hover:text-brand"
              onClick={() => selectDay(null)}
            >
              <Undo2 className="size-[18px]" />
              Back to today
            </Button>
          </div>
        )}
      </PageFrame>

      <BookAppointmentWindow
        request={booking}
        onClose={() => setBooking(null)}
        onBooked={handleBooked}
      />
    </>
  );
}
