"use client";

import { ChevronLeft, Phone } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { MoreMenu, type VisitActions } from "@/components/appointment/more-menu";
import { VisitProgress } from "@/components/appointment/visit-progress";
import { PatientAvatar } from "@/components/patients/patient-avatar";
import { StatusBadge } from "@/components/schedule/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import type { AppointmentDetails } from "@/lib/appointments";
import { longDay } from "@/lib/days";
import { formatPhone } from "@/lib/patients";
import { formatTime } from "@/lib/times";
import { cn } from "@/lib/utils";
import { nextStep } from "@/lib/visit-status";

/** The page to go back to. */
export type BackTo = "home" | "schedule";

const backLinks = {
  home: { href: "/", label: "Back to home" },
  schedule: { href: "/schedule", label: "Back to schedule" },
};

interface HeaderProps extends VisitActions {
  appointment: AppointmentDetails;
  backTo: BackTo;
  /** A new status is being saved. */
  busy: boolean;
}

/** Height of the bar at the bottom on phones, above the main menu. */
const ACTION_BAR_HEIGHT = "69px";

const dateAndTime = ({ appointmentDate, appointmentTime }: AppointmentDetails) =>
  `${longDay(appointmentDate)}, ${formatTime(appointmentTime.slice(0, 5))}`;

/** Without `to` it holds the link's place until the page is known. */
export function DesktopBackLink({ to }: { to?: BackTo }) {
  if (!to) return <div className="h-10 max-md:hidden" />;
  const { href, label } = backLinks[to];

  return (
    <Link
      href={href}
      className={cn(
        buttonVariants({ variant: "ghost" }),
        "-ml-2.5 gap-[5px] self-start rounded-[9px] pr-3 pl-1.5 text-body-soft max-md:hidden"
      )}
    >
      <ChevronLeft className="size-[18px]" />
      {label}
    </Link>
  );
}

export function PhoneTopBar({
  backTo = "schedule",
  children,
}: {
  backTo?: BackTo;
  children?: React.ReactNode;
}) {
  const { href, label } = backLinks[backTo];

  return (
    <div className="flex min-h-[65px] items-center gap-1.5 border-b bg-muted py-2.5 pr-4 pl-1.5 md:hidden">
      <Link
        href={href}
        aria-label={label}
        className={buttonVariants({ variant: "ghost", size: "icon-lg" })}
      >
        <ChevronLeft className="size-5" />
      </Link>
      <span className="flex-1 text-lg leading-6 font-medium">Appointment</span>
      {children}
    </div>
  );
}

function StatusAndTags({ appointment }: { appointment: AppointmentDetails }) {
  const { status, isWalkIn, isOnline } = appointment;
  const tags = [isWalkIn && "Walk-in", isOnline && "Online"].filter(
    (tag) => tag !== false
  );

  return (
    <>
      <StatusBadge
        status={status}
        className="rounded-[7px] px-2.5 py-px text-sm leading-[22px] md:rounded-[7px] md:px-2.5 md:py-px md:leading-[22px]"
      />
      {tags.map((tag) => (
        <span
          key={tag}
          className="rounded-[7px] bg-secondary px-[9px] py-px text-sm leading-[22px] whitespace-nowrap text-secondary-foreground"
        >
          {tag}
        </span>
      ))}
    </>
  );
}

function CallLink({
  appointment: { patient },
  className,
}: {
  appointment: AppointmentDetails;
  className?: string;
}) {
  return (
    <a
      href={`tel:+91${patient.phone}`}
      aria-label={`Call ${patient.name}`}
      className={cn(buttonVariants({ variant: "outline", size: "lg" }), className)}
    >
      <Phone />
      Call
    </a>
  );
}

function MainButton({
  appointment,
  busy,
  onChangeStatus,
  className,
}: HeaderProps & { className?: string }) {
  const next = nextStep[appointment.status];
  if (!next) return null;

  return (
    <Button
      variant="brand"
      size="lg"
      disabled={busy}
      className={cn("px-5", className)}
      onClick={() => onChangeStatus(next.status)}
    >
      {busy ? "Saving…" : next.label}
    </Button>
  );
}

function DesktopHeader(props: HeaderProps) {
  const { appointment, backTo } = props;
  const { patient, status } = appointment;

  return (
    <div className="flex flex-col gap-3.5 border-b bg-muted px-7 pt-3.5 pb-[22px] max-md:hidden">
      <DesktopBackLink to={backTo} />
      <div className="flex items-center gap-4">
        <PatientAvatar
          name={patient.name}
          className="size-14 rounded-[14px] text-lg text-secondary-foreground"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h1 className="min-w-0 text-[28px] leading-9 font-medium wrap-anywhere">
              {patient.name}
            </h1>
            <StatusAndTags appointment={appointment} />
          </div>
          <p className="text-muted-foreground">
            {dateAndTime(appointment)}, {formatPhone(patient.phone)}
          </p>
        </div>
        <div className="flex gap-2">
          <CallLink appointment={appointment} className="pr-4 pl-3.5" />
          <MoreMenu {...props} status={status} />
          <MainButton {...props} />
        </div>
      </div>
      <VisitProgress appointment={appointment} />
    </div>
  );
}

function PhoneHeader(props: HeaderProps) {
  const { appointment, backTo } = props;
  const { patient, status } = appointment;

  return (
    <div className="md:hidden">
      <PhoneTopBar backTo={backTo}>
        <MoreMenu {...props} status={status} />
      </PhoneTopBar>
      <div className="flex flex-col gap-4 px-4 pt-4">
        <div className="flex items-center gap-3">
          <PatientAvatar
            name={patient.name}
            className="size-12 rounded-[14px] text-base text-secondary-foreground"
          />
          <div className="min-w-0">
            <h1 className="text-[22px] leading-7 font-medium wrap-anywhere">
              {patient.name}
            </h1>
            <p className="text-sm leading-5 text-muted-foreground">
              {formatPhone(patient.phone)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-2 gap-y-1.5">
          <p className="w-full">{dateAndTime(appointment)}</p>
          <StatusAndTags appointment={appointment} />
        </div>
        <VisitProgress appointment={appointment} />
      </div>
    </div>
  );
}

/** The bar above the main menu on phones. */
export function PhoneActionBarFrame({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-x-0 bottom-[calc(55px+max(14px,env(safe-area-inset-bottom)))] z-20 flex gap-2.5 border-t bg-background px-4 py-3 md:hidden">
      {children}
    </div>
  );
}

/** Call and the main button, always in reach on phones. */
function PhoneActionBar(props: HeaderProps) {
  useEffect(() => {
    // Messages at the bottom of the screen appear above the bar
    const { style } = document.documentElement;
    style.setProperty("--action-bar-height", ACTION_BAR_HEIGHT);

    return () => {
      style.removeProperty("--action-bar-height");
    };
  }, []);

  return (
    <PhoneActionBarFrame>
      <CallLink
        appointment={props.appointment}
        className={cn(
          "text-base leading-5",
          nextStep[props.appointment.status] ? "w-31" : "flex-1"
        )}
      />
      <MainButton {...props} className="flex-1 text-base leading-5" />
    </PhoneActionBarFrame>
  );
}

export function AppointmentHeader(props: HeaderProps) {
  return (
    <>
      <DesktopHeader {...props} />
      <PhoneHeader {...props} />
      <PhoneActionBar {...props} />
    </>
  );
}
