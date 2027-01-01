import { NextRequest, NextResponse } from "next/server";

import { createChargeSchema } from "@/lib/validations/charge.schema";
import { createCharge } from "@/services/charge.service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = createChargeSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid due details",
          errors: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const { charge, created } = await createCharge(parsed.data);

    return NextResponse.json(
      {
        success: true,
        message: created
          ? "Old due added successfully"
          : "Old due was already added",
        data: charge,
      },
      { status: created ? 201 : 200 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    if (message === "PATIENT_NOT_FOUND") {
      return NextResponse.json(
        { success: false, message: "Patient not found" },
        { status: 404 }
      );
    }

    if (message === "CHARGE_ALREADY_SAVED") {
      return NextResponse.json(
        {
          success: false,
          message: "This due was already added with different details",
        },
        { status: 409 }
      );
    }

    console.error("Create charge error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to add the due" },
      { status: 500 }
    );
  }
}
