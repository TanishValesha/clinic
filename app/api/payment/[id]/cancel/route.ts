import { NextRequest, NextResponse } from "next/server";

import {
  cancelPaymentSchema,
  paymentIdSchema,
} from "@/lib/validations/payment.schema";
import { cancelPayment } from "@/services/payment.service";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!paymentIdSchema.safeParse(id).success) {
      return NextResponse.json(
        { success: false, message: "Invalid payment ID" },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = cancelPaymentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Cancellation reason is required",
          errors: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const payment = await cancelPayment(id, parsed.data.reason);

    return NextResponse.json({
      success: true,
      message: "Payment cancelled successfully",
      data: payment,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    if (message === "PAYMENT_NOT_FOUND") {
      return NextResponse.json(
        { success: false, message: "Payment not found" },
        { status: 404 }
      );
    }

    if (message === "PAYMENT_ALREADY_CANCELLED") {
      return NextResponse.json(
        { success: false, message: "Payment is already cancelled" },
        { status: 409 }
      );
    }

    console.error("Cancel payment error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to cancel payment" },
      { status: 500 }
    );
  }
}
