import type { Metadata } from "next";
import { Suspense } from "react";

import {
  PaymentsScreen,
  PaymentsView,
} from "@/components/payments-page/payments-screen";

export const metadata: Metadata = { title: "Payments" };

export default function PaymentsPage() {
  // The day is in the address, which isn't known when the page is built
  return (
    <Suspense fallback={<PaymentsView asked={null} />}>
      <PaymentsScreen />
    </Suspense>
  );
}
