import { NextRequest, NextResponse } from "next/server";

import { patientIdSchema } from "@/lib/validations/patient.schema";
import { getPatientAccount } from "@/services/account.service";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!patientIdSchema.safeParse(id).success) {
      return NextResponse.json(
        { success: false, message: "Invalid patient ID" },
        { status: 400 }
      );
    }

    const account = await getPatientAccount(id);

    if (!account) {
      return NextResponse.json(
        { success: false, message: "Patient not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: account });
  } catch (error) {
    console.error("Get patient account error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to load the patient's account" },
      { status: 500 }
    );
  }
}
