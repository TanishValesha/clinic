import { updateAppointmentStatus } from "@/services/appointment.service";
import {
  NextRequest,
  NextResponse,
} from "next/server";

import { z } from "zod";

const updateStatusSchema = z.object({
  status: z.enum([
    "SCHEDULED",
    "ARRIVED",
    "COMPLETED",
    "NO_SHOW",
    "CANCELLED",
  ]),
  cancellationReason: z.string().trim().min(1).optional(),
});

type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(
  req: NextRequest,
  { params }: RouteParams
) {
  try {
    const { id } = await params;

    const body = await req.json();

    const parsed = updateStatusSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid request body",
          errors: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const { status, cancellationReason } = parsed.data;

    if (
      status === "CANCELLED" &&
      !cancellationReason
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Cancellation reason is required",
        },
        { status: 400 }
      );
    }

    const appointment = await updateAppointmentStatus(
      id,
      status,
      cancellationReason
    );

    return NextResponse.json(
      {
        success: true,
        message: "Appointment status updated successfully",
        data: appointment,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Update appointment status error:", error);

    const message =
      error instanceof Error ? error.message : "";

    if (message === "APPOINTMENT_NOT_FOUND") {
      return NextResponse.json(
        {
          success: false,
          message: "Appointment not found",
        },
        { status: 404 }
      );
    }

    if (message === "INVALID_STATUS_TRANSITION") {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid appointment status transition",
        },
        { status: 409 }
      );
    }

    if (message === "APPOINTMENT_TIME_NOT_REACHED") {
      return NextResponse.json(
        {
          success: false,
          message: "Appointment time has not been reached yet",
        },
        { status: 409 }
      );
    }

    if (message === "APPOINTMENT_CHANGED") {
      return NextResponse.json(
        {
          success: false,
          message: "Appointment changed. Please try again.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Failed to update appointment status",
      },
      { status: 500 }
    );
  }
}