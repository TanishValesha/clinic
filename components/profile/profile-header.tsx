import { ChevronLeft, Pencil, Phone, Plus, TriangleAlert } from "lucide-react";
import Link from "next/link";

import { PhoneActionBar } from "@/components/layout/phone-action-bar";
import { PatientAvatar } from "@/components/patients/patient-avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { type BackLink, toPatients } from "@/lib/back-links";
import { formatAge, formatPhone, type PatientRecord } from "@/lib/patients";
import { cn } from "@/lib/utils";
import { bloodGroups, genders } from "@/lib/validations/patient-form.schema";

/** A speech bubble with a phone, because lucide has no brand icons. */
function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-[18px]", className)}
    >
      <path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3.5 20.5l1.7-5A8.4 8.4 0 1 1 21 11.5z" />
      <path d="M9 9.5c0 3 2.5 5.5 5.5 5.5" />
    </svg>
  );
}

function WhatsAppLink({
  patient,
  className,
}: {
  patient: PatientRecord;
  className?: string;
}) {
  if (patient.whatsappOptOut) {
    return (
      <Button variant="outline" size="lg" disabled className={className}>
        <WhatsAppIcon />
        WhatsApp off
      </Button>
    );
  }

  return (
    <a
      href={`https://wa.me/91${patient.phone}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`WhatsApp ${patient.name}`}
      className={cn(
        buttonVariants({ variant: "outline", size: "lg" }),
        className
      )}
    >
      <WhatsAppIcon className="text-status-completed-foreground" />
      WhatsApp
    </a>
  );
}

function CallLink({
  patient,
  className,
}: {
  patient: PatientRecord;
  className?: string;
}) {
  return (
    <a
      href={`tel:+91${patient.phone}`}
      aria-label={`Call ${patient.name}`}
      className={cn(
        buttonVariants({ variant: "outline", size: "lg" }),
        className
      )}
    >
      <Phone />
      Call
    </a>
  );
}

function EditButton({ onEdit }: { onEdit: () => void }) {
  return (
    <Button
      variant="outline"
      size="icon-lg"
      aria-label="Edit patient details"
      onClick={onEdit}
    >
      <Pencil />
    </Button>
  );
}

/** Without `back` it holds the link's place until the page is known. */
export function DesktopBackLink({ back }: { back?: BackLink }) {
  if (!back) return <div className="h-10 max-md:hidden" />;

  return (
    <Link
      href={back.href}
      className={cn(
        buttonVariants({ variant: "ghost" }),
        "-ml-2.5 gap-[5px] self-start rounded-[9px] pr-3 pl-1.5 text-body-soft max-md:hidden"
      )}
    >
      <ChevronLeft className="size-[18px]" />
      {back.label}
    </Link>
  );
}

export function PhoneTopBar({
  back = toPatients,
  children,
}: {
  back?: BackLink;
  children?: React.ReactNode;
}) {
  return (
    <div className="sticky top-0 z-10 flex min-h-[65px] items-center gap-1.5 border-b bg-muted py-2.5 pr-4 pl-1.5 md:hidden">
      <Link
        href={back.href}
        aria-label={back.label}
        className={buttonVariants({ variant: "ghost", size: "icon-lg" })}
      >
        <ChevronLeft className="size-5" />
      </Link>
      <span className="flex-1 text-lg leading-6 font-medium">Patient</span>
      {children}
    </div>
  );
}

const labelOf = (
  options: readonly { value: string; label: string }[],
  value: string | null
) => options.find((option) => option.value === value)?.label;

function Identity({ patient }: { patient: PatientRecord }) {
  const facts = [
    labelOf(genders, patient.gender),
    patient.birthdate && formatAge(patient.birthdate),
    labelOf(bloodGroups, patient.bloodGroup),
    formatPhone(patient.phone),
  ].filter(Boolean);
  const allergies = patient.allergies?.trim();

  return (
    <>
      <PatientAvatar
        name={patient.name}
        className="size-15 rounded-[18px] bg-avatar-strong text-xl text-avatar-strong-foreground md:size-18 md:rounded-[20px] md:text-2xl"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 md:gap-[3px]">
        <h1 className="text-2xl leading-[30px] font-medium wrap-anywhere md:text-[32px] md:leading-[38px]">
          {patient.name}
        </h1>
        <p className="text-muted-foreground tabular-nums max-md:text-sm max-md:leading-5">
          {facts.join(", ")}
        </p>
        {allergies ? (
          <p className="flex gap-[7px] text-alert-foreground">
            <TriangleAlert
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            <span className="min-w-0 wrap-anywhere">Allergy: {allergies}</span>
          </p>
        ) : (
          <p className="text-sm leading-5 text-muted-foreground">
            Allergies not recorded
          </p>
        )}
      </div>
    </>
  );
}

/** The top of the page. The visit path goes inside it. */
export function ProfileHeader({
  patient,
  back,
  dues,
  onEdit,
  onBook,
  children,
}: {
  patient: PatientRecord;
  back: BackLink;
  /** For phones and tablets, which have no room for it beside the visits. */
  dues: React.ReactNode;
  onEdit: () => void;
  onBook: () => void;
  children: React.ReactNode;
}) {
  return (
    <>
      <PhoneTopBar back={back}>
        <div className="flex gap-2">
          {dues}
          <EditButton onEdit={onEdit} />
        </div>
      </PhoneTopBar>

      <div className="flex flex-col gap-[18px] border-b bg-muted px-4 pt-4 pb-2.5 md:gap-3.5 md:px-7 md:py-3.5">
        <DesktopBackLink back={back} />
        <div className="flex items-center gap-3.5 md:gap-[18px]">
          <Identity patient={patient} />
          <div className="flex gap-2 max-md:hidden">
            <div className="lg:hidden">{dues}</div>
            <WhatsAppLink patient={patient} className="pr-4 pl-[13px]" />
            <CallLink patient={patient} className="pr-4 pl-[13px]" />
            <EditButton onEdit={onEdit} />
          </div>
        </div>
        {children}
      </div>

      <PhoneActionBar>
        <WhatsAppLink patient={patient} className="flex-none px-2.5" />
        <CallLink patient={patient} className="min-w-0 flex-1 px-2" />
        <Button
          size="lg"
          className="min-w-0 flex-1 px-2 font-medium"
          onClick={onBook}
        >
          <Plus />
          Book
        </Button>
      </PhoneActionBar>
    </>
  );
}
