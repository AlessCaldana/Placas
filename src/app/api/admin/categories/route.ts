import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { isDatabaseConfigured } from "@/lib/db";
import { recordAdminActivity } from "@/lib/services/activity-log";
import { createAdminCategory, findCategorySummary } from "@/lib/services/categories";
import { BODY_LIMITS, bodyErrorResponse, readBoundedJson } from "@/lib/request-body";
import { isCrossOriginRequest } from "@/lib/request-origin";
import { categoryErrorResponse } from "@/lib/category-errors";
import { parseNewCategoryInput } from "@/lib/validators/category";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (isCrossOriginRequest(request)) {
    return NextResponse.json({ error: "invalid_request" }, { status: 403 });
  }
  const admin = await requireAdmin(request);
  if (admin instanceof NextResponse) return admin;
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
    const parent = parsed.data.parentId ? await findCategorySummary(parsed.data.parentId).catch(() => null) : null;
    await recordAdminActivity(
      admin,
      "category.create",
      { type: "category", id: category.id, label: category.name },
      parent ? { parent: parent.name } : undefined,
    );
    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    return categoryErrorResponse(error);
  }
}
