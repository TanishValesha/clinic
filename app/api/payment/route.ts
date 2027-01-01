import { NextRequest, NextResponse } from "next/server";

import { todayInIndia } from "@/lib/days";
import { formatRupees } from "@/lib/patients";
import {
  createPaymentSchema,
  getPaymentsQuerySchema,
} from "@/lib/validations/payment.schema";
import {
  createPayment,
  getPaymentsOfDay,
  PaymentTooHighError,
} from "@/services/payment.service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = createPaymentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid payment details",
          errors: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const { payment, created } = await createPayment(parsed.data);

    return NextResponse.json(
      {
        success: true,
        message: created
          ? "Payment recorded successfully"
          : "Payment was already recorded",
        data: payment,
      },
      { status: created ? 201 : 200 }
    );
  } catch (error) {
    if (error instanceof PaymentTooHighError) {
      return NextResponse.json(
        {
          success: false,
          message: error.pending
            ? `Only ${formatRupees(error.pending)} is pending`
            : "Nothing is pending",
        },
        { status: 409 }
      );
    }

    const message = error instanceof Error ? error.message : "";

    if (message === "PATIENT_NOT_FOUND") {
      return NextResponse.json(
        { success: false, message: "Patient not found" },
        { status: 404 }
      );
    }

    if (message === "CHARGE_NOT_FOUND") {
      return NextResponse.json(
        {
          success: false,
          message: "The selected visit has no charge for this patient",
        },
        { status: 404 }
      );
    }

    if (message === "PAYMENT_ALREADY_SAVED") {
      return NextResponse.json(
        {
          success: false,
          message:
            "This payment was already recorded with different details",
        },
        { status: 409 }
      );
    }

    console.error("Create payment error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to record payment" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const parsed = getPaymentsQuerySchema.safeParse(
      Object.fromEntries(req.nextUrl.searchParams)
    );

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid payment date",
          errors: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const result = await getPaymentsOfDay(parsed.data.date ?? todayInIndia());

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error("Get payments error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to load payments" },
      { status: 500 }
    );
  }
}
