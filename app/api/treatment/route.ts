import { createTreatmentSchema } from "@/lib/validations/treatment.schema";
import { createTreatment, getAllTreatments } from "@/services/treatment.service";
import { NextResponse } from "next/server";
import { z } from "zod";



export async function POST(req: Request) {
  try {
    const body = await req.json();

    const validatedData =
      createTreatmentSchema.parse(body);

    const treatment =
      await createTreatment(validatedData);

    return NextResponse.json(
      {
        success: true,
        message: "Treatment created successfully",
        data: treatment,
      },
      { status: 201 }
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
        message: "Failed to create treatment",
      },
      { status: 500 }
    );
  }
}


export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const includeInactive =
      searchParams.get("includeInactive") === "true";

    const treatmentList =
      await getAllTreatments(includeInactive);

    return NextResponse.json(
      {
        success: true,
        data: treatmentList,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error(error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch treatments",
      },
      { status: 500 }
    );
  }
}