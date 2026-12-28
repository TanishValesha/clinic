import { getAppointmentById, rescheduleAppointment } from "@/services/appointment.service";
import {
  appointmentIdSchema,
  rescheduleAppointmentSchema,
} from "@/lib/validations/appointment.schema";
import { NextRequest, NextResponse } from "next/server";

type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  req: NextRequest,
  { params }: RouteParams
) {
  try {
    const { id } = await params;

    if (!appointmentIdSchema.safeParse(id).success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid appointment ID",
        },
        { status: 400 }
      );
    }

    const appointment = await getAppointmentById(id);

    if (!appointment) {
      return NextResponse.json(
        {
          success: false,
          message: "Appointment not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: appointment,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Get appointment error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch appointment",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: RouteParams
) {
  try {
    const { id } = await params;

    if (!appointmentIdSchema.safeParse(id).success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid appointment ID",
        },
        { status: 400 }
      );
    }

    const body = await req.json();

    const parsed = rescheduleAppointmentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Valid appointment date and time are required",
          errors: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const { appointmentDate, appointmentTime } = parsed.data;

    const appointment = await rescheduleAppointment(
      id,
      appointmentDate,
      appointmentTime
    );

    return NextResponse.json(
      {
        success: true,
        message: "Appointment rescheduled successfully",
        data: appointment,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Reschedule appointment error:", error);

    const message =
      error instanceof Error ? error.message : "";

    if (message === "APPOINTMENT_NOT_FOUND") {
      return NextResponse.json(
        { success: false, message: "Appointment not found" },
        { status: 404 }
      );
    }

    if (message === "APPOINTMENT_IN_PAST") {
      return NextResponse.json(
        {
          success: false,
          message: "Appointment must be in the future",
        },
        { status: 400 }
      );
    }

    if (message === "APPOINTMENT_NOT_RESCHEDULABLE") {
      return NextResponse.json(
        {
          success: false,
          message: "Only scheduled appointments can be rescheduled",
        },
        { status: 409 }
      );
    }

    // PostgreSQL unique constraint violation
    const cause =
      error instanceof Error ? error.cause : undefined;

    if (
      cause &&
      typeof cause === "object" &&
      "code" in cause &&
      cause.code === "23505"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "This appointment slot is already booked",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Failed to reschedule appointment",
      },
      { status: 500 }
    );
  }
}