import type { Metadata } from "next";

import { ComingNext } from "@/components/layout/coming-next";

export const metadata: Metadata = { title: "Schedule" };

export default function SchedulePage() {
  return <ComingNext title="Schedule" />;
}
