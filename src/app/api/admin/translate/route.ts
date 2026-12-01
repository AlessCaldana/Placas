import { NextResponse } from "next/server";
import { rejectWithoutAdminSession } from "@/lib/admin-auth";
import { BODY_LIMITS, bodyErrorResponse, readBoundedJson } from "@/lib/request-body";
import { isCrossOriginRequest } from "@/lib/request-origin";
import { parseTranslateInput, TranslationError, translateTexts } from "@/lib/translation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (isCrossOriginRequest(request)) {
    return NextResponse.json({ error: "invalid_request" }, { status: 403 });
  }
  const denied = await rejectWithoutAdminSession(request);
  if (denied) return denied;

  const read = await readBoundedJson(request, BODY_LIMITS.smallJson);
  if (!read.ok) return bodyErrorResponse(read.error);
  const input = parseTranslateInput(read.value);
  if (!input) return NextResponse.json({ error: "invalid_request" }, { status: 400 });

  try {
    return NextResponse.json(await translateTexts(input.texts, input.targets, input.source));
  } catch (error) {
    if (error instanceof TranslationError && error.code === "translation_not_configured") {
      return NextResponse.json({ error: error.code }, { status: 503 });
    }
    return NextResponse.json({ error: "translation_failed" }, { status: 502 });
  }
}
