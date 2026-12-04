import { NextResponse } from "next/server";
import { rejectWithoutAdminSession, requireAdmin } from "@/lib/admin-auth";
import { isDatabaseConfigured } from "@/lib/db";
import { productTranslationLocales } from "@/lib/product-translations";
import { diffValues, recordAdminActivity, type ActivityChange } from "@/lib/services/activity-log";
import {
  deleteAdminProduct,
  getAdminProduct,
  ProductSaveError,
  updateAdminProduct,
  type AdminProductDetails,
} from "@/lib/services/products";
import type { AdminProduct } from "@/lib/demo-data";
import { parseNewProductInput, resolveImageOrder, type NewProductInput } from "@/lib/validators/product";
import {
  bufferRequestWithinProductImageLimit,
  contentLengthExceedsProductImageLimit,
  deleteProductImageFiles,
  storeProductImageFiles,
  validateProductImageContents,
  validateProductImageFiles,
} from "@/lib/product-images";
import { isCrossOriginRequest } from "@/lib/request-origin";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ referenceCode: string }> };

/** What changed in a product edit, for the activity log. */
function productChanges(
  before: AdminProductDetails,
  input: NewProductInput,
  saved: AdminProduct,
  /** The photo list saved, or undefined when the photos did not change. */
  finalImages: readonly string[] | undefined,
): ActivityChange[] {
  const path = (parts: string[]) => parts.join(" · ");
  const changes = diffValues([
    ["reference", before.referenceCode, input.referenceCode || before.referenceCode],
    ["nameFr", before.translations.fr.name, input.translations?.fr?.name ?? before.translations.fr.name],
    ["name", before.name, input.name],
    ["descriptionFr", before.translations.fr.description, input.translations?.fr?.description ?? before.translations.fr.description],
    ["description", before.description, input.description],
    ["price", before.price.toFixed(2), Number(input.price).toFixed(2)],
    ["quantity", before.quantity, input.quantity],
    ["size", before.size, input.size],
    ["material", before.material, input.material],
    ["status", before.status, input.status.toLowerCase()],
    ["category", path(before.categoryPath), saved.category === "—" ? "" : saved.category],
    ["secondLocation", before.extraCategoryPaths.map(path), saved.extraCategories ?? []],
    ["showOnHero", before.showOnHero ? "✓" : null, (input.showOnHero ?? before.showOnHero) ? "✓" : null],
  ]);
  // Other languages: only which ones changed.
  const otherLocales = productTranslationLocales.filter((locale) => {
    if (locale === "fr") return false;
    const next = input.translations?.[locale];
    const current = before.translations[locale];
    return next !== undefined && (next.name !== current.name || next.description !== current.description || next.material !== current.material);
  });
  if (otherLocales.length) changes.push({ field: "translations", from: null, to: otherLocales.join(", ") });
  // Photos added, removed or moved: the count before and after.
  if (finalImages && finalImages.join("|") !== before.images.join("|")) {
    changes.push({ field: "photos", from: String(before.images.length), to: String(finalImages.length) });
  }
  return changes;
}

export async function GET(request: Request, { params }: RouteContext) {
  const denied = await rejectWithoutAdminSession(request);
  if (denied) return denied;
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "database_not_configured" }, { status: 503 });
  try {
    const { referenceCode } = await params;
    const product = await getAdminProduct(referenceCode);
    return product
      ? NextResponse.json(product)
      : NextResponse.json({ error: "product_not_found" }, { status: 404 });
  } catch {
    return NextResponse.json({ error: "database_unavailable" }, { status: 503 });
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  if (isCrossOriginRequest(request)) {
    return NextResponse.json({ error: "invalid_request" }, { status: 403 });
  }
  const admin = await requireAdmin(request);
  if (admin instanceof NextResponse) return admin;
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "database_not_configured" }, { status: 503 });
  if (contentLengthExceedsProductImageLimit(request.headers.get("content-length"))) {
    return NextResponse.json({ error: "request_too_large" }, { status: 413 });
  }
  const boundedRequest = await bufferRequestWithinProductImageLimit(request);
  if (!boundedRequest) return NextResponse.json({ error: "request_too_large" }, { status: 413 });
  let body: unknown = null;
  let files: File[] = [];
  if (boundedRequest.headers.get("content-type")?.includes("multipart/form-data")) {
    const form = await boundedRequest.formData().catch(() => null);
    const field = form?.get("product");
    if (typeof field === "string") {
      try { body = JSON.parse(field); } catch { body = null; }
    }
    files = (form?.getAll("photos") ?? []).filter(
      (value): value is File => value instanceof File && value.size > 0,
    );
  } else {
    body = await boundedRequest.json().catch(() => null);
  }
  const parsed = parseNewProductInput(body);
  if (!parsed.ok) return NextResponse.json({ error: "invalid_product" }, { status: 400 });
  const imageError = validateProductImageFiles(files);
  if (imageError) return NextResponse.json({ error: imageError }, { status: 400 });
  const imageContentsError = await validateProductImageContents(files);
  if (imageContentsError) return NextResponse.json({ error: imageContentsError }, { status: 400 });
  let uploadedUrls: string[] = [];
  try {
    const { referenceCode } = await params;
    // Read before saving, to log what changed and to check the photos kept.
    const before = await getAdminProduct(referenceCode).catch(() => null);
    const order = parsed.data.imageOrder;
    if (order) {
      if (!before) return NextResponse.json({ error: "product_not_found" }, { status: 404 });
      // Same check as after the upload, before writing any file.
      const placeholders = files.map((_, index) => `pending-${index}`);
      if (!resolveImageOrder(order, before.images, placeholders)) {
        return NextResponse.json({ error: "invalid_product" }, { status: 400 });
      }
    }
    if (files.length) uploadedUrls = await storeProductImageFiles(files);
    // With an order: kept photos and new ones in that order. Without: new files replace all.
    const finalUrls = order && before
      ? resolveImageOrder(order, before.images, uploadedUrls) ?? undefined
      : files.length ? uploadedUrls : undefined;
    const result = await updateAdminProduct(referenceCode, parsed.data, finalUrls);
    // Only the photos that are no longer used leave the disk.
    const removed = finalUrls ? result.previousImages.filter((url) => !finalUrls.includes(url)) : [];
    if (removed.length) await deleteProductImageFiles(removed).catch(() => undefined);
    const changes = before ? productChanges(before, parsed.data, result.product, finalUrls) : [];
    await recordAdminActivity(
      admin,
      "product.update",
      { type: "product", id: result.product.reference, label: result.product.name },
      { changes },
    );
    return NextResponse.json(result.product);
  } catch (error) {
    await deleteProductImageFiles(uploadedUrls).catch(() => undefined);
    if (error instanceof ProductSaveError) {
      return NextResponse.json({ error: error.code }, { status: 400 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "reference_in_use" }, { status: 409 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") {
      return NextResponse.json({ error: "product_not_found" }, { status: 404 });
    }
    // The real cause goes to the server log (Hostinger), never to the browser.
    console.error("product_save_failed", { action: "update", error });
    return NextResponse.json({ error: "product_save_failed" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  if (isCrossOriginRequest(request)) {
    return NextResponse.json({ error: "invalid_request" }, { status: 403 });
  }
  const admin = await requireAdmin(request);
  if (admin instanceof NextResponse) return admin;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "database_not_configured" }, { status: 503 });
  }
  try {
    const { referenceCode } = await params;
    // Read before deleting, so the log keeps the name and the main facts.
    const before = await getAdminProduct(referenceCode).catch(() => null);
    const imageUrls = await deleteAdminProduct(referenceCode);
    if (!imageUrls) {
      return NextResponse.json({ error: "product_not_found" }, { status: 404 });
    }
    await deleteProductImageFiles(imageUrls).catch(() => undefined);
    await recordAdminActivity(
      admin,
      "product.delete",
      { type: "product", id: referenceCode, label: before?.translations.fr.name || before?.name || referenceCode },
      before
        ? { price: before.price.toFixed(2), category: before.categoryPath.join(" · "), photos: before.images.length }
        : undefined,
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "product_delete_failed" }, { status: 500 });
  }
}
