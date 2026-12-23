
import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

import { patientIdSchema } from "@/lib/validations/patient.schema";
import { restorePatient } from "@/services/patient.service";

export async function PATCH(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    patientIdSchema.parse(id);

    const patient = await restorePatient(id);

    if (!patient) {
      return NextResponse.json(
        {
          success: false,
          message: "Archived patient not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Patient restored successfully",
      data: patient,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { success: false, message: "Invalid patient ID" },
        { status: 400 }
      );
    }

    console.error("Restore patient error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
