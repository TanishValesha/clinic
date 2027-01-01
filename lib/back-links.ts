/** Where the back link at the top of a page leads. */
export interface BackLink {
  href: string;
  label: string;
}

type Query = Record<string, string | string[] | undefined>;

export const toSchedule: BackLink = {
  href: "/schedule",
  label: "Back to schedule",
};
export const toPatients: BackLink = { href: "/patients", label: "Patients" };
const toDues: BackLink = { href: "/dues", label: "Dues" };
const toHome: BackLink = { href: "/", label: "Back to home" };

/** An appointment that is opened from a patient's profile. */
export const appointmentFromProfile = (id: string, patientId: string) =>
  `/appointments/${id}?patient=${patientId}`;

export function appointmentBackLink({ from, patient }: Query): BackLink {
  if (typeof patient === "string") {
    return {
      href: `/patients/${encodeURIComponent(patient)}`,
      label: "Back to patient",
    };
  }
  return from === "home" ? toHome : toSchedule;
}

/** The profile, leading back to the Dues page. */
export const profileFromDues = (patientId: string) =>
  `/patients/${patientId}?from=dues`;

/** The Payments page of a day that isn't today. */
export const paymentsOn = (day: string) => `/payments?date=${day}`;

/** The profile, leading back to the payments of that day. */
export const profileFromPayments = (patientId: string, day: string) =>
  `/patients/${patientId}?from=payments&date=${day}`;

/** The profile, leading back to the appointment it is opened from. */
export function profileFromAppointment(
  id: string,
  patientId: string,
  back: BackLink
) {
  const profile = `/patients/${patientId}`;
  // It was opened from the profile, so going there is going back
  if (back.href === profile) return profile;

  return `${profile}?appointment=${id}${back.href === toHome.href ? "&from=home" : ""}`;
}

export function profileBackLink({ appointment, from, date }: Query): BackLink {
  if (typeof appointment !== "string") {
    if (from === "payments") {
      return {
        href:
          typeof date === "string"
            ? paymentsOn(encodeURIComponent(date))
            : "/payments",
        label: "Payments",
      };
    }
    return from === "dues" ? toDues : toPatients;
  }

  return {
    href: `/appointments/${encodeURIComponent(appointment)}${from === "home" ? "?from=home" : ""}`,
    label: "Back to appointment",
  };
}
