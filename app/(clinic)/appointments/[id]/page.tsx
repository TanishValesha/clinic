import type { Metadata } from "next";
import { Suspense } from "react";

import { AppointmentFrame } from "@/components/appointment/appointment-frame";
import { AppointmentScreen } from "@/components/appointment/appointment-screen";
import { AppointmentSkeleton } from "@/components/appointment/appointment-skeleton";
import { appointmentBackLink } from "@/lib/back-links";

// Without the patient's name, which would stay in the browser's history
export const metadata: Metadata = { title: "Appointment" };

export default function AppointmentPage({
  params,
  searchParams,
}: PageProps<"/appointments/[id]">) {
  return (
    <AppointmentFrame>
      <Suspense fallback={<AppointmentSkeleton />}>
        {Promise.all([params, searchParams]).then(([{ id }, query]) => (
          <AppointmentScreen
            key={id}
            id={id}
            backTo={appointmentBackLink(query)}
          />
        ))}
      </Suspense>
    </AppointmentFrame>
  );
}
