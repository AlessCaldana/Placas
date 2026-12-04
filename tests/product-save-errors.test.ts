import { describe, expect, it } from "vitest";
import { productSaveErrorKey, productSaveNetworkErrorKey } from "@/components/admin/product-save-errors";
import { fitWithin, needsShrinking, PHOTO_KEEP_BYTES, PHOTO_MAX_SIDE, renameFor } from "@/lib/photo-resize";
import { translate } from "@/messages";

describe("message when saving a product fails", () => {
  it("names the real cause instead of blaming the database", () => {
    expect(productSaveErrorKey(401)).toBe("admin.form.sessionExpired");
    expect(productSaveErrorKey(401, "unauthorized")).toBe("admin.form.sessionExpired");
    expect(productSaveErrorKey(413)).toBe("admin.form.requestTooLarge");
    expect(productSaveErrorKey(413, "request_too_large")).toBe("admin.form.requestTooLarge");
    for (const status of [502, 503, 504]) expect(productSaveErrorKey(status)).toBe("admin.form.serverBusy");
    expect(productSaveErrorKey(404, "product_not_found")).toBe("admin.form.productGone");
    expect(productSaveErrorKey(409, "reference_in_use")).toBe("admin.form.referenceInUse");
    expect(productSaveErrorKey(500, "product_save_failed")).toBe("admin.form.saveFailed");
    expect(productSaveNetworkErrorKey).toBe("admin.form.networkError");
  });

  it("no longer tells the user to check the database connection", () => {
    for (const locale of ["it", "es", "fr", "en", "nl", "de"] as const) {
      expect(translate(locale, "admin.form.saveFailed")).not.toMatch(/database|banca dati|base de datos|base de données|databank|Datenbank/i);
      expect(translate(locale, "admin.database.unavailable")).not.toContain("DATABASE_URL");
    }
  });
});

describe("shrinking photos before upload", () => {
  it("fits the longest side within the limit, keeping the proportions", () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: PHOTO_MAX_SIDE, height: 1500 });
    expect(fitWithin(3024, 4032)).toEqual({ width: 1500, height: PHOTO_MAX_SIDE });
    expect(fitWithin(1200, 800)).toEqual({ width: 1200, height: 800 });
  });

  it("only touches big or heavy photos", () => {
    expect(needsShrinking(PHOTO_KEEP_BYTES - 1, 1600, 1200)).toBe(false);
    expect(needsShrinking(PHOTO_KEEP_BYTES + 1, 1600, 1200)).toBe(true);
    expect(needsShrinking(200 * 1024, 4032, 3024)).toBe(true);
  });

  it("gives the new file the extension of its type", () => {
    expect(renameFor("IMG_1234.HEIC.png", "image/jpeg")).toBe("IMG_1234.HEIC.jpg");
    expect(renameFor("targa.webp", "image/jpeg")).toBe("targa.jpg");
    expect(renameFor("logo.png", "image/png")).toBe("logo.png");
    expect(renameFor(".png", "image/jpeg")).toBe("foto.jpg");
  });
});
