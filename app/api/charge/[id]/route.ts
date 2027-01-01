import { NextRequest, NextResponse } from "next/server";

import { formatRupees } from "@/lib/patients";
import {
  chargeIdSchema,
  updateChargeSchema,
} from "@/lib/validations/charge.schema";
import {
  ChargeTooLowError,
  DiscountTooHighError,
  updateCharge,
} from "@/services/charge.service";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!chargeIdSchema.safeParse(id).success) {
      return NextResponse.json(
        { success: false, message: "Invalid charge ID" },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = updateChargeSchema.safeParse(body);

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

    const charge = await updateCharge(id, parsed.data);

    return NextResponse.json({
      success: true,
      message: "Charge saved successfully",
      data: charge,
    });
  } catch (error) {
    if (error instanceof DiscountTooHighError) {
      return NextResponse.json(
        {
          success: false,
          message: `The discount can't be more than ${formatRupees(error.highest)}`,
        },
        { status: 409 }
      );
    }

    if (error instanceof ChargeTooLowError) {
      return NextResponse.json(
        {
          success: false,
          message: `${formatRupees(error.paid)} is already paid, so the charge can't be less`,
        },
        { status: 409 }
      );
    }

    if (error instanceof Error && error.message === "CHARGE_NOT_FOUND") {
      return NextResponse.json(
        { success: false, message: "Charge not found" },
        { status: 404 }
      );
    }

    console.error("Update charge error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to save the charge" },
      { status: 500 }
    );
  }
}
