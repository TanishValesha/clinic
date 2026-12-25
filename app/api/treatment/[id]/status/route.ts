import { updateTreatmentStatusSchema } from "@/lib/validations/treatment.schema";
import { updateTreatmentStatus } from "@/services/treatment.service";
import { NextResponse } from "next/server";
import { z } from "zod";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!z.string().uuid().safeParse(id).success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid treatment ID",
        },
        { status: 400 }
      );
    }

    const body = await req.json();

    const { isActive } =
      updateTreatmentStatusSchema.parse(body);

    const treatment =
      await updateTreatmentStatus(id, isActive);

    if (!treatment) {
      return NextResponse.json(
        {
          success: false,
          message: "Treatment not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: isActive
          ? "Treatment activated successfully"
          : "Treatment deactivated successfully",
        data: treatment,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          errors: error.flatten(),
        },
        { status: 400 }
      );
    }

    console.error(error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to update treatment status",
      },
      { status: 500 }
    );
  }
}