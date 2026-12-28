import {
  appointmentIdSchema,
  updateAppointmentDetailsSchema,
} from "@/lib/validations/appointment.schema";
import { updateAppointmentDetails } from "@/services/appointment.service";
import { NextRequest, NextResponse } from "next/server";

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

    const parsed = updateAppointmentDetailsSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid appointment details",
          errors: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const appointment = await updateAppointmentDetails(
      id,
      parsed.data
    );

    return NextResponse.json(
      {
        success: true,
        message: "Appointment details updated successfully",
        data: appointment,
      },
      { status: 200 }
    );
  } catch (error) {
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

    if (message === "APPOINTMENT_NOT_EDITABLE") {
      return NextResponse.json(
        {
          success: false,
          message:
            "Only scheduled or arrived appointments can be edited",
        },
        { status: 409 }
      );
    }

    if (message === "INVALID_OR_INACTIVE_TREATMENT") {
      return NextResponse.json(
        {
          success: false,
          message:
            "One or more treatments are invalid or inactive",
        },
        { status: 400 }
      );
    }

    console.error("Update appointment details error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to update appointment details",
      },
      { status: 500 }
    );
  }
}
