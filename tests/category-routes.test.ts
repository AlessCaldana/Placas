import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findSessionUser: vi.fn(),
  updateAdminCategory: vi.fn(),
  createAdminCategory: vi.fn(),
  createAdminProduct: vi.fn(),
  findCategorySummary: vi.fn(),
  recordAdminActivity: vi.fn(),
}));

vi.mock("@/lib/services/activity-log", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/services/activity-log")>()),
  recordAdminActivity: mocks.recordAdminActivity,
}));
vi.mock("@/lib/services/admin-users", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/services/admin-users")>()),
  findSessionUser: mocks.findSessionUser,
}));
vi.mock("@/lib/services/categories", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/services/categories")>()),
  updateAdminCategory: mocks.updateAdminCategory,
  createAdminCategory: mocks.createAdminCategory,
  findCategorySummary: mocks.findCategorySummary,
}));
vi.mock("@/lib/services/products", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/services/products")>()),
  createAdminProduct: mocks.createAdminProduct,
}));

import { PATCH } from "@/app/api/admin/categories/[id]/route";
import { POST as createCategory } from "@/app/api/admin/categories/route";
import { POST as createProduct } from "@/app/api/admin/products/route";
import { ADMIN_SESSION_COOKIE, createSessionToken } from "@/lib/admin-session";
import { CategoryError } from "@/lib/services/categories";
import { ProductSaveError } from "@/lib/services/products";

const USER_ID = "3f0c8a52-7d1e-4b8a-9c3e-2a1b4c5d6e7f";
const CATEGORY_ID = "0a2b2920-9d0f-4536-8f29-6c7c08669243";

function jsonRequest(path: string, method: string, body: unknown, signedIn = true) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (signedIn) headers.cookie = `${ADMIN_SESSION_COOKIE}=${createSessionToken(USER_ID, 3)}`;
  return new Request(`http://localhost:3000${path}`, {
    method,
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const patch = (id: string, body: unknown, signedIn = true) =>
  PATCH(jsonRequest(`/api/admin/categories/${id}`, "PATCH", body, signedIn), {
    params: Promise.resolve({ id }),
  });

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("ADMIN_AUTH", "");
  vi.stubEnv("AUTH_SECRET", "test-secret-with-at-least-32-bytes!!");
  vi.stubEnv("DATABASE_URL", "mysql://unused:unused@localhost:3306/unused");
  mocks.findSessionUser.mockReset().mockResolvedValue({
    id: USER_ID,
    email: "maria@example.com",
    name: "Maria",
    role: "ADMIN",
    active: true,
    sessionVersion: 3,
  });
  mocks.updateAdminCategory.mockReset();
  mocks.createAdminCategory.mockReset();
  mocks.createAdminProduct.mockReset();
  mocks.findCategorySummary.mockReset().mockResolvedValue(null);
  mocks.recordAdminActivity.mockReset().mockResolvedValue(undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("PATCH /api/admin/categories/[id]", () => {
  it("refuses without a session before reading the body", async () => {
    const response = await patch(CATEGORY_ID, "{not json", false);
    expect(response.status).toBe(401);
    expect(mocks.updateAdminCategory).not.toHaveBeenCalled();
  });

  it("answers 404 for an id that is not a UUID", async () => {
    const response = await patch("../etc", { active: true });
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "category_not_found" });
  });

  it("validates the body", async () => {
    for (const body of [{}, { name: "" }, { parentId: "Auto" }, { translations: { it: 1 } }]) {
      const response = await patch(CATEGORY_ID, body);
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: "invalid_category" });
    }
    expect(mocks.updateAdminCategory).not.toHaveBeenCalled();
  });

  it("delegates the validated edit and returns the category", async () => {
    mocks.updateAdminCategory.mockResolvedValue({ id: CATEGORY_ID, name: "Voitures" });
    mocks.findCategorySummary
      .mockResolvedValueOnce({ name: "Auto", parentName: null, active: true })
      .mockResolvedValueOnce({ name: "Voitures", parentName: null, active: true });
    const response = await patch(CATEGORY_ID, {
      name: " Voitures ",
      parentId: null,
      countsAsItems: true,
      translations: { it: "Auto", en: "" },
    });
    expect(response.status).toBe(200);
    expect(mocks.updateAdminCategory).toHaveBeenCalledWith(CATEGORY_ID, {
      name: "Voitures",
      parentId: null,
      countsAsItems: true,
      translations: { it: "Auto", en: "" },
    });
    // The activity log gets who did it and what changed.
    expect(mocks.recordAdminActivity).toHaveBeenCalledWith(
      expect.objectContaining({ id: USER_ID, name: "Maria" }),
      "category.update",
      { type: "category", id: CATEGORY_ID, label: "Voitures" },
      {
        changes: [
          { field: "name", from: "Auto", to: "Voitures" },
          { field: "countsAsItems", from: null, to: "✓" },
          { field: "translations", from: null, to: "it, en" },
        ],
      },
    );
  });

  it("does not log a failed edit", async () => {
    mocks.updateAdminCategory.mockRejectedValueOnce(new CategoryError("category_cycle"));
    await patch(CATEGORY_ID, { active: true });
    expect(mocks.recordAdminActivity).not.toHaveBeenCalled();
  });

  it("maps the service errors to their codes", async () => {
    const cases = [
      [new CategoryError("category_cycle"), 409, "category_cycle"],
      [new CategoryError("category_too_deep"), 409, "category_too_deep"],
      [new CategoryError("category_exists"), 409, "category_exists"],
      [new CategoryError("category_parent_not_found"), 404, "category_parent_not_found"],
      [Object.assign(new Error("unique"), { code: "P2002" }), 409, "category_exists"],
      [new Error("boom"), 500, "category_save_failed"],
    ] as const;
    for (const [error, status, code] of cases) {
      mocks.updateAdminCategory.mockRejectedValueOnce(error);
      const response = await patch(CATEGORY_ID, { parentId: CATEGORY_ID });
      expect(response.status, code).toBe(status);
      expect(await response.json()).toEqual({ error: code });
    }
    mocks.updateAdminCategory.mockResolvedValueOnce(null);
    expect((await patch(CATEGORY_ID, { active: false })).status).toBe(404);
  });
});

describe("POST /api/admin/categories", () => {
  it("validates and passes countsAsItems and translations", async () => {
    mocks.createAdminCategory.mockResolvedValue({ id: CATEGORY_ID });
    const ok = await createCategory(
      jsonRequest("/api/admin/categories", "POST", {
        name: "Idées cadeaux",
        countsAsItems: true,
        translations: { it: "Idee regalo" },
      }),
    );
    expect(ok.status).toBe(201);
    expect(mocks.createAdminCategory).toHaveBeenCalledWith({
      name: "Idées cadeaux",
      parentId: null,
      active: true,
      countsAsItems: true,
      translations: { it: "Idee regalo" },
    });
    const bad = await createCategory(jsonRequest("/api/admin/categories", "POST", { name: "A", parentId: "x" }));
    expect(bad.status).toBe(400);
    mocks.createAdminCategory.mockRejectedValueOnce(new CategoryError("category_too_deep"));
    const deep = await createCategory(
      jsonRequest("/api/admin/categories", "POST", { name: "A", parentId: CATEGORY_ID }),
    );
    expect(deep.status).toBe(409);
    expect(await deep.json()).toEqual({ error: "category_too_deep" });
  });
});

describe("POST /api/admin/products with categoryId", () => {
  it("answers 400 category_not_found when the category does not exist", async () => {
    mocks.createAdminProduct.mockRejectedValueOnce(new ProductSaveError("category_not_found"));
    const response = await createProduct(
      jsonRequest("/api/admin/products", "POST", {
        referenceCode: "PF-999",
        name: "Targa",
        categoryId: CATEGORY_ID,
        size: "20 × 30 cm",
        price: "10",
        status: "PUBLISHED",
      }),
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "category_not_found" });
    expect(mocks.createAdminProduct.mock.calls[0][0]).toMatchObject({ categoryId: CATEGORY_ID });
  });
});
