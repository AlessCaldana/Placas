import { NextResponse } from "next/server";
import { rejectWithoutAdminSession } from "@/lib/admin-auth";
import { categoryErrorResponse } from "@/lib/category-errors";
import { isDatabaseConfigured } from "@/lib/db";
import { deleteAdminCategory, updateAdminCategory } from "@/lib/services/categories";
import { BODY_LIMITS, bodyErrorResponse, readBoundedJson } from "@/lib/request-body";
import { isCrossOriginRequest } from "@/lib/request-origin";
import { isCategoryId, parseCategoryUpdateInput } from "@/lib/validators/category";

export const dynamic = "force-dynamic";

function notFound() {
  return NextResponse.json({ error: "category_not_found" }, { status: 404 });
}

/**
 * Edits a category. Body (every field optional, at least one):
 * `{ name?, parentId?, active?, countsAsItems?, translations? }`.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (isCrossOriginRequest(request)) {
    return NextResponse.json({ error: "invalid_request" }, { status: 403 });
  }
  // Session first: the body is only read for a signed-in administrator.
  const denied = await rejectWithoutAdminSession(request);
  if (denied) return denied;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "database_not_configured" }, { status: 503 });
  }
  const { id } = await params;
  if (!isCategoryId(id)) return notFound();
  const read = await readBoundedJson(request, BODY_LIMITS.smallJson);
  if (!read.ok) return bodyErrorResponse(read.error);
  const parsed = parseCategoryUpdateInput(read.value);
  if (!parsed.ok) {
    return NextResponse.json({ error: "invalid_category" }, { status: 400 });
  }

  try {
    const category = await updateAdminCategory(id.toLowerCase(), parsed.data);
    return category ? NextResponse.json(category) : notFound();
  } catch (error) {
    return categoryErrorResponse(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (isCrossOriginRequest(request)) {
    return NextResponse.json({ error: "invalid_request" }, { status: 403 });
  }
  const denied = await rejectWithoutAdminSession(request);
  if (denied) return denied;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "database_not_configured" }, { status: 503 });
  }
  try {
    const { id } = await params;
    if (!isCategoryId(id)) return notFound();
    const result = await deleteAdminCategory(id.toLowerCase());
    if (result === "not_found") return notFound();
    if (result === "in_use") {
      return NextResponse.json({ error: "category_in_use" }, { status: 409 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "category_delete_failed" }, { status: 500 });
  }
}
