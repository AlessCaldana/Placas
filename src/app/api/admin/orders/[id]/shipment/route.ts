import { NextResponse } from "next/server";
import { requireAdmin, type AdminIdentity } from "@/lib/admin-auth";
import { isDatabaseConfigured } from "@/lib/db";
import { bufferRequestWithinProductImageLimit } from "@/lib/product-images";
import { recordAdminActivity } from "@/lib/services/activity-log";
import { findCarrier } from "@/lib/shipping-carriers";
import { clearOrderShipment, markOrderShipped } from "@/lib/services/shipments";
import { isUuid } from "@/lib/validators/review";
import { parseShipmentInput } from "@/lib/validators/shipment";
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

/** Shared checks; returns the order id and the admin, or the response to send. */
async function guard(
  request: Request,
  params: Promise<{ id: string }>,
): Promise<{ id: string; admin: AdminIdentity } | { response: NextResponse }> {
  if (isCrossOriginRequest(request)) {
    return { response: NextResponse.json({ error: "invalid_request" }, { status: 403 }) };
  }
  const admin = await requireAdmin(request);
  if (admin instanceof NextResponse) return { response: admin };
  if (!isDatabaseConfigured()) {
    return { response: NextResponse.json({ error: "database_not_configured" }, { status: 503 }) };
  }
  const { id } = await params;
  if (!isUuid(id)) {
    return { response: NextResponse.json({ error: "order_not_found" }, { status: 404 }) };
  }
  return { id, admin };
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const checked = await guard(request, params);
  if ("response" in checked) return checked.response;
  const input = parseShipmentInput(await readJsonBody(request));
  if (!input) return NextResponse.json({ error: "invalid_shipment" }, { status: 400 });

  try {
    const order = await markOrderShipped(checked.id, input);
    if (!order) return NextResponse.json({ error: "order_not_found" }, { status: 404 });
    await recordAdminActivity(
      checked.admin,
      "shipment.save",
      { type: "order", id: checked.id, label: order.orderNumber },
      { carrier: findCarrier(input.carrier)?.name ?? input.carrier, tracking: input.trackingNumber ?? "" },
    );
    return NextResponse.json(order);
  } catch (error) {
    console.error("shipment_save_failed", error);
    return NextResponse.json({ error: "shipment_save_failed" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const checked = await guard(request, params);
  if ("response" in checked) return checked.response;
  try {
    const order = await clearOrderShipment(checked.id);
    if (!order) return NextResponse.json({ error: "order_not_found" }, { status: 404 });
    await recordAdminActivity(checked.admin, "shipment.undo", {
      type: "order",
      id: checked.id,
      label: order.orderNumber,
    });
    return NextResponse.json(order);
  } catch (error) {
    console.error("shipment_save_failed", error);
    return NextResponse.json({ error: "shipment_save_failed" }, { status: 500 });
  }
}
