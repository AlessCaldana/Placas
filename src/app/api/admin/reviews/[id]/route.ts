import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { isDatabaseConfigured } from "@/lib/db";
import { bufferRequestWithinProductImageLimit } from "@/lib/product-images";
import { recordAdminActivity } from "@/lib/services/activity-log";
import { deleteReview, findReviewLabel, reviewLabel, setReviewStatus } from "@/lib/services/reviews";
import { isUuid, parseReviewStatusInput } from "@/lib/validators/review";
import { isCrossOriginRequest } from "@/lib/request-origin";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 2 * 1024;

// Defence in depth on top of the SameSite session cookie.
async function readJsonBody(request: Request): Promise<unknown> {
  // Stops reading as soon as the body exceeds the limit.
  const bounded = await bufferRequestWithinProductImageLimit(request, MAX_BODY_BYTES);
  if (!bounded) return null;
  return bounded.json().catch(() => null);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (isCrossOriginRequest(request)) {
    return NextResponse.json({ error: "invalid_request" }, { status: 403 });
  }
  const admin = await requireAdmin(request);
  if (admin instanceof NextResponse) return admin;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "database_not_configured" }, { status: 503 });
  }
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: "review_not_found" }, { status: 404 });
  const body = await readJsonBody(request);
  const status = parseReviewStatusInput(body);
  if (!status) return NextResponse.json({ error: "invalid_review_status" }, { status: 400 });

  try {
    const review = await setReviewStatus(id, status);
    if (!review) return NextResponse.json({ error: "review_not_found" }, { status: 404 });
    await recordAdminActivity(
      admin,
      "review.status",
      { type: "review", id, label: reviewLabel(review) },
      { status: review.status.toLowerCase() },
    );
    return NextResponse.json(review);
  } catch {
    return NextResponse.json({ error: "review_save_failed" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (isCrossOriginRequest(request)) {
    return NextResponse.json({ error: "invalid_request" }, { status: 403 });
  }
  const admin = await requireAdmin(request);
  if (admin instanceof NextResponse) return admin;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "database_not_configured" }, { status: 503 });
  }
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: "review_not_found" }, { status: 404 });
  try {
    const label = await findReviewLabel(id).catch(() => null);
    const deleted = await deleteReview(id);
    if (!deleted) return NextResponse.json({ error: "review_not_found" }, { status: 404 });
    await recordAdminActivity(admin, "review.delete", { type: "review", id, label });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "review_delete_failed" }, { status: 500 });
  }
}
