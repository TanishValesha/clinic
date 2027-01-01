import { NextRequest, NextResponse } from "next/server";

import {
  addVisitChargeSchema,
  chargeIdSchema,
} from "@/lib/validations/charge.schema";
import { addVisitCharge } from "@/services/charge.service";

const problems: Record<string, { message: string; status: number }> = {
  APPOINTMENT_NOT_FOUND: { message: "Appointment not found", status: 404 },
  VISIT_NOT_COMPLETED: {
    message: "Only completed visits can be charged",
    status: 409,
  },
  CHARGE_EXISTS: { message: "This visit already has a charge", status: 409 },
};

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!chargeIdSchema.safeParse(id).success) {
      return NextResponse.json(
        { success: false, message: "Invalid appointment ID" },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = addVisitChargeSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid charge",
          errors: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Charge added successfully",
        data: await addVisitCharge(id, parsed.data),
      },
      { status: 201 }
    );
  } catch (error) {
    const problem = error instanceof Error ? problems[error.message] : null;

    if (problem) {
      return NextResponse.json(
        { success: false, message: problem.message },
        { status: problem.status }
      );
    }

    console.error("Add visit charge error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to add the charge" },
      { status: 500 }
    );
  }
}
