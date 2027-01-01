import type { Metadata } from "next";

import { DuesScreen } from "@/components/dues/dues-screen";

export const metadata: Metadata = { title: "Pending dues" };

export default function DuesPage() {
  return <DuesScreen />;
}
