import type { Metadata } from "next";
import { Suspense } from "react";

import { ProfileScreen } from "@/components/profile/profile-screen";
import { ProfilePageSkeleton } from "@/components/profile/profile-skeleton";
import { profileBackLink } from "@/lib/back-links";

// Without the patient's name, which would stay in the browser's history
export const metadata: Metadata = { title: "Patient" };

export default function PatientPage({
  params,
  searchParams,
}: PageProps<"/patients/[id]">) {
  return (
    <Suspense fallback={<ProfilePageSkeleton />}>
      {Promise.all([params, searchParams]).then(([{ id }, query]) => (
        <ProfileScreen key={id} id={id} back={profileBackLink(query)} />
      ))}
    </Suspense>
  );
}
