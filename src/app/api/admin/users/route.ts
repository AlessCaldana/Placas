import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { adminUserErrorResponse } from "@/lib/admin-user-errors";
import { isDatabaseConfigured } from "@/lib/db";
import { BODY_LIMITS, bodyErrorResponse, readBoundedJson } from "@/lib/request-body";
import { isCrossOriginRequest } from "@/lib/request-origin";
import { recordAdminActivity } from "@/lib/services/activity-log";
import { createAdminUser, listAdminUsers } from "@/lib/services/admin-users";
import { parseCreateAdminUserInput } from "@/lib/validators/admin-user";

export const dynamic = "force-dynamic";

/** Panel accounts. SUPERADMIN only. */
export async function GET(request: Request) {
  const admin = await requireAdmin(request, { role: "SUPERADMIN" });
  if (admin instanceof NextResponse) return admin;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "database_not_configured" }, { status: 503 });
  }
  try {
    const users = await listAdminUsers();
    return NextResponse.json({ users: users.map((user) => ({ ...user, isSelf: user.id === admin.id })) });
  } catch {
    return NextResponse.json({ error: "users_unavailable" }, { status: 503 });
  }
}

/** Creates an account. SUPERADMIN only. */
export async function POST(request: Request) {
  if (isCrossOriginRequest(request)) {
    return NextResponse.json({ error: "invalid_request" }, { status: 403 });
  }
  const admin = await requireAdmin(request, { role: "SUPERADMIN" });
  if (admin instanceof NextResponse) return admin;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "database_not_configured" }, { status: 503 });
  }

  const read = await readBoundedJson(request, BODY_LIMITS.smallJson);
  if (!read.ok) return bodyErrorResponse(read.error);
  const parsed = parseCreateAdminUserInput(read.value);
  if (!parsed.ok) {
    const body = parsed.error === "weak_password" ? { error: parsed.error, reason: parsed.reason } : { error: parsed.error };
    return NextResponse.json(body, { status: 400 });
  }

  try {
    const user = await createAdminUser(parsed.value);
    await recordAdminActivity(
      admin,
      "user.create",
      { type: "user", id: user.id, label: `${user.name} (${user.email})` },
      { role: user.role },
    );
    return NextResponse.json({ ...user, isSelf: false }, { status: 201 });
  } catch (error) {
    return adminUserErrorResponse(error, "user_save_failed");
  }
}
