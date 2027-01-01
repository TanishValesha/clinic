import { NextRequest, NextResponse } from "next/server";

import {
  appointmentIdSchema,
  updateRemarkSchema,
} from "@/lib/validations/appointment.schema";
import { updateRemark } from "@/services/appointment.service";

const fail = (status: number, message: string) =>
  NextResponse.json({ success: false, message }, { status });

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!appointmentIdSchema.safeParse(id).success) {
      return fail(400, "Invalid appointment ID");
    }

    const body = await req.json().catch(() => null);
    const parsed = updateRemarkSchema.safeParse(body);

    if (!parsed.success) {
      return fail(400, "Invalid remark");
    }

    return NextResponse.json({
      success: true,
      message: "Remark saved successfully",
      data: await updateRemark(id, parsed.data.remark),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    if (message === "APPOINTMENT_NOT_FOUND") {
      return fail(404, "Appointment not found");
    }
    if (message === "VISIT_NOT_COMPLETED") {
      return fail(409, "Only completed visits can have a remark");
    }

    console.error("Update remark error:", error);
    return fail(500, "Failed to save the remark");
  }
}
