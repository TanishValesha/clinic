import { updateTreatmentSchema } from "@/lib/validations/treatment.schema";
import { getTreatmentById, updateTreatment } from "@/services/treatment.service";
import { NextResponse } from "next/server";
import { z } from "zod";


export async function GET(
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

    const treatment =
      await getTreatmentById(id);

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
        data: treatment,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch treatment",
      },
      { status: 500 }
    );
  }
}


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

    const validatedData =
      updateTreatmentSchema.parse(body);

    const treatment =
      await updateTreatment(id, validatedData);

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
        message: "Treatment updated successfully",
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
        message: "Failed to update treatment",
      },
      { status: 500 }
    );
  }
}