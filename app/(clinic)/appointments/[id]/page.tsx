import type { Metadata } from "next";
import { Suspense } from "react";

import { AppointmentLoading } from "@/components/appointment/appointment-loading";
import { AppointmentScreen } from "@/components/appointment/appointment-screen";

// Without the patient's name, which would stay in the browser's history
export const metadata: Metadata = { title: "Appointment" };

export default function AppointmentPage({
  params,
  searchParams,
}: PageProps<"/appointments/[id]">) {
  return (
    <Suspense fallback={<AppointmentLoading />}>
      {Promise.all([params, searchParams]).then(([{ id }, { from }]) => (
        <AppointmentScreen
          key={id}
          id={id}
          backTo={from === "home" ? "home" : "schedule"}
        />
      ))}
    </Suspense>
  );
}
