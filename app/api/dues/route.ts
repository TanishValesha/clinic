import { NextRequest, NextResponse } from "next/server";

import { getDuesQuerySchema } from "@/lib/validations/dues.schema";
import { getDues } from "@/services/account.service";

export async function GET(request: NextRequest) {
  try {
    const parsed = getDuesQuerySchema.safeParse(
      Object.fromEntries(request.nextUrl.searchParams)
    );

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid dues filters",
          errors: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const result = await getDues(parsed.data);

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error("Get dues error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to load dues" },
      { status: 500 }
    );
  }
}
