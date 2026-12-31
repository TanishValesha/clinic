"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import {
  BookAppointmentWindow,
  type BookingRequest,
} from "@/components/booking/book-appointment-window";
import { PageFrame } from "@/components/layout/page-frame";
import { Button } from "@/components/ui/button";

/** Stays in place while the appointment inside it loads. */
export function AppointmentFrame({ children }: { children: React.ReactNode }) {
  const [booking, setBooking] = useState<BookingRequest | null>(null);

  return (
    <>
      <PageFrame
        action={
          <Button className="h-[42px] pr-[18px]" onClick={() => setBooking({})}>
            <Plus />
            Book appointment
          </Button>
        }
      >
        {children}
      </PageFrame>
      <BookAppointmentWindow
        request={booking}
        onClose={() => setBooking(null)}
      />
    </>
  );
}
