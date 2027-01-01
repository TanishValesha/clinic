
import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

import { isUniqueViolation } from "@/lib/db-error";

import {
  createPatientSchema,
} from "@/lib/validations/patient.schema";

import {
  createPatient,
  getPatients,
} from "@/services/patient.service";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = createPatientSchema.parse(body);
    const patient = await createPatient(validatedData);

    return NextResponse.json(
      {
        success: true,
        message: "Patient registered successfully",
        data: patient,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          success: false,
          message: "Validation failed",
          errors: error.issues,
        },
        { status: 400 }
      );
    }

    // PostgreSQL unique constraint violation
    if (isUniqueViolation(error, "patients_phone_unique")) {
      return NextResponse.json(
        {
          success: false,
          message: "A patient with this phone number already exists",
        },
        { status: 409 }
      );
    }

    console.error("Create patient error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;

    const page = Number(params.get("page") ?? 1);
    const limit = Number(params.get("limit") ?? 10);

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid pagination parameters",
        },
        { status: 400 }
      );
    }

    const sortByParam = params.get("sortBy") ?? "createdAt";
    const orderParam = params.get("order") ?? "desc";

    if (!["name", "createdAt", "updatedAt"].includes(sortByParam)) {
      return NextResponse.json(
        { success: false, message: "Invalid sortBy value" },
        { status: 400 }
      );
    }

    if (!["asc", "desc"].includes(orderParam)) {
      return NextResponse.json(
        { success: false, message: "Invalid order value" },
        { status: 400 }
      );
    }

    const result = await getPatients({
      page,
      limit,
      search: params.get("search")?.trim() || undefined,
      gender: (params.get("gender") || undefined) as
        | "MALE"
        | "FEMALE"
        | "OTHER"
        | undefined,
      bloodGroup: params.get("bloodGroup") || undefined,
      medicalCondition: params.get("medicalCondition") || undefined,
      sortBy: sortByParam as "name" | "createdAt" | "updatedAt",
      order: orderParam as "asc" | "desc",
      includeArchived: params.get("includeArchived") === "true",
      hasDues: params.get("hasDues") === "true",
    });

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Get patients error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
