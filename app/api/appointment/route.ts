import {
  createAppointmentSchema,
  getAppointmentsQuerySchema,
} from "@/lib/validations/appointment.schema";
import { createAppointment, getAppointments } from "@/services/appointment.service";
import { NextResponse } from "next/server";
import { z } from "zod";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const validatedData =
      createAppointmentSchema.parse(body);

    const appointment =
      await createAppointment(validatedData);

    return NextResponse.json(
      {
        success: true,
        message: "Appointment booked successfully",
        data: appointment,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
     if (
    error instanceof Error &&
    error.message === "APPOINTMENT_IN_PAST"
  ) {
    return NextResponse.json(
      {
        success: false,
        message: "Appointment must be scheduled in the future",
      },
      { status: 400 }
    );
  }
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid appointment data",
          errors: error.flatten(),
        },
        { status: 400 }
      );
    }

    if (error instanceof Error) {
      if (error.message === "PATIENT_NOT_FOUND") {
        return NextResponse.json(
          {
            success: false,
            message: "Patient not found",
          },
          { status: 404 }
        );
      }

      if (
        error.message ===
        "INVALID_OR_INACTIVE_TREATMENT"
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              "One or more treatments are invalid or inactive",
          },
          { status: 400 }
        );
      }

      const cause = error.cause as
        | {
            code?: string;
            constraint_name?: string;
          }
        | undefined;

      if (
        cause?.code === "23505" &&
        cause.constraint_name ===
          "appointments_active_slot_unique"
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              "This appointment slot is already booked",
          },
          { status: 409 }
        );
      }
    }

    console.error(error);

    return NextResponse.json(
      {
        success: false,
        message: "Internal server error",
      },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const query = getAppointmentsQuerySchema.parse(
      Object.fromEntries(searchParams)
    );

    const result = await getAppointments(query);

    return NextResponse.json(
      {
        success: true,
        ...result,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid appointment filters",
          errors: error.issues,
        },
        { status: 400 }
      );
    }

    console.error(error);

    return NextResponse.json(
      {
        success: false,
        message: "Internal server error",
      },
      { status: 500 }
    );
  }
}