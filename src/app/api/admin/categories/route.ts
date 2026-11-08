import { NextResponse } from "next/server";
import { rejectWithoutAdminSession } from "@/lib/admin-auth";
import { isDatabaseConfigured } from "@/lib/db";
import { createAdminCategory } from "@/lib/services/categories";
import { BODY_LIMITS, bodyErrorResponse, readBoundedJson } from "@/lib/request-body";
import { isCrossOriginRequest } from "@/lib/request-origin";
import { categoryErrorResponse } from "@/lib/category-errors";
import { parseNewCategoryInput } from "@/lib/validators/category";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (isCrossOriginRequest(request)) {
    return NextResponse.json({ error: "invalid_request" }, { status: 403 });
  }
  const denied = await rejectWithoutAdminSession(request);
  if (denied) return denied;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "database_not_configured" }, { status: 503 });
  }

  const read = await readBoundedJson(request, BODY_LIMITS.smallJson);
  if (!read.ok) return bodyErrorResponse(read.error);
  const parsed = parseNewCategoryInput(read.value);
  if (!parsed.ok) {
    return NextResponse.json({ error: "invalid_category" }, { status: 400 });
  }

  try {
    const category = await createAdminCategory(parsed.data);
    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    return categoryErrorResponse(error);
  }
}
