import { NextRequest, NextResponse } from "next/server";

import { formatRupees } from "@/lib/patients";
import {
  chargeIdSchema,
  updateDiscountSchema,
} from "@/lib/validations/charge.schema";
import { DiscountTooHighError, updateDiscount } from "@/services/charge.service";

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
    const parsed = updateDiscountSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid discount",
          errors: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const charge = await updateDiscount(id, parsed.data.discount);

    return NextResponse.json({
      success: true,
      message: "Discount saved successfully",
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

    if (error instanceof Error && error.message === "CHARGE_NOT_FOUND") {
      return NextResponse.json(
        { success: false, message: "Charge not found" },
        { status: 404 }
      );
    }

    console.error("Update discount error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to save the discount" },
      { status: 500 }
    );
  }
}
