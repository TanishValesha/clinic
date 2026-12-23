
import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

import {
  patientIdSchema,
  updatePatientSchema,
} from "@/lib/validations/patient.schema";

import {
  getPatientById,
  updatePatient,
  archivePatient,
} from "@/services/patient.service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: NextRequest,
  { params }: RouteContext
) {
  try {
    const { id } = await params;

    patientIdSchema.parse(id);

    const patient = await getPatientById(id);

    if (!patient) {
      return NextResponse.json(
        { success: false, message: "Patient not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: patient,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { success: false, message: "Invalid patient ID" },
        { status: 400 }
      );
    }

    console.error("Get patient error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const { id } = await params;

    patientIdSchema.parse(id);

    const body = await request.json();
    const validatedData = updatePatientSchema.parse(body);

    const patient = await updatePatient(id, validatedData);

    if (!patient) {
      return NextResponse.json(
        { success: false, message: "Patient not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Patient updated successfully",
      data: patient,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          success: false,
          message: "Validation failed",
          errors: error.issues,
        },
        { status: 400 }
      );
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "A patient with this phone number already exists",
        },
        { status: 409 }
      );
    }

    console.error("Update patient error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: RouteContext
) {
  try {
    const { id } = await params;

    patientIdSchema.parse(id);

    const patient = await archivePatient(id);

    if (!patient) {
      return NextResponse.json(
        {
          success: false,
          message: "Patient not found or already archived",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Patient archived successfully",
      data: patient,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { success: false, message: "Invalid patient ID" },
        { status: 400 }
      );
    }

    console.error("Archive patient error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
