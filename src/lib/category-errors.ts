import { NextResponse } from "next/server";
import { CategoryError, type CategoryErrorCode } from "@/lib/services/categories";

const statusByCode: Record<CategoryErrorCode, number> = {
  category_parent_not_found: 404,
  category_exists: 409,
  category_too_deep: 409,
  category_cycle: 409,
};

/** JSON answer for an error thrown while creating or editing a category. */
export function categoryErrorResponse(error: unknown): NextResponse {
  if (error instanceof CategoryError) {
    return NextResponse.json({ error: error.code }, { status: statusByCode[error.code] });
  }
  // Unique slug or (categoryId, locale) race with another save.
  if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
    return NextResponse.json({ error: "category_exists" }, { status: 409 });
  }
  return NextResponse.json({ error: "category_save_failed" }, { status: 500 });
}
