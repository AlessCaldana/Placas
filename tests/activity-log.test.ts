import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  adminActivity: { create: vi.fn(), count: vi.fn(), findMany: vi.fn(), groupBy: vi.fn(), deleteMany: vi.fn() },
}));
const configured = vi.hoisted(() => ({ value: true }));

vi.mock("@/lib/db", () => ({ getDb: () => db, isDatabaseConfigured: () => configured.value }));

import {
  ACTIVITY_PAGE_SIZE,
  diffValues,
  isActivityGroup,
  listAdminActivities,
  purgeOldActivities,
  recordAdminActivity,
} from "@/lib/services/activity-log";

const flavio = { id: "3f0c8a52-7d1e-4b8a-9c3e-2a1b4c5d6e7f", name: "Flavio", email: "pfdeco@example.com", dev: false, bootstrap: false };

beforeEach(() => {
  configured.value = true;
  for (const fn of Object.values(db.adminActivity)) fn.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("recording activity", () => {
  it("stores who did what on which item", async () => {
    db.adminActivity.create.mockResolvedValue({});
    await recordAdminActivity(flavio, "product.delete", { type: "product", id: "PFD-23", label: "POP Toki Doki" }, { price: "5.00" });
    expect(db.adminActivity.create).toHaveBeenCalledWith({
      data: {
        actorId: flavio.id,
        actorName: "Flavio",
        actorEmail: "pfdeco@example.com",
        action: "product.delete",
        targetType: "product",
        targetId: "PFD-23",
        targetLabel: "POP Toki Doki",
        details: { price: "5.00" },
      },
    });
  });

  it("keeps no account link for the development and bootstrap identities", async () => {
    db.adminActivity.create.mockResolvedValue({});
    await recordAdminActivity({ ...flavio, id: "dev", name: "Sviluppo", dev: true }, "auth.login");
    expect(db.adminActivity.create.mock.calls[0][0].data).toMatchObject({ actorId: null, actorName: "Sviluppo" });
  });

  it("never breaks the action when the database fails, and does nothing without a database", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    db.adminActivity.create.mockRejectedValue(new Error("connection refused"));
    await expect(recordAdminActivity(flavio, "product.update")).resolves.toBeUndefined();
    configured.value = false;
    db.adminActivity.create.mockClear();
    await recordAdminActivity(flavio, "product.update");
    expect(db.adminActivity.create).not.toHaveBeenCalled();
  });

  it("shortens labels that do not fit the column", async () => {
    db.adminActivity.create.mockResolvedValue({});
    await recordAdminActivity(flavio, "product.create", { type: "product", label: "x".repeat(250) });
    expect(db.adminActivity.create.mock.calls[0][0].data.targetLabel).toHaveLength(200);
  });
});

describe("changed fields", () => {
  it("lists only what changed, with empty values as null", () => {
    expect(
      diffValues([
        ["price", "5.00", "10.00"],
        ["size", "20 x 30 cm", "20 x 30 cm"],
        ["material", "", "Aluminium"],
        ["quantity", 3, null],
        ["secondLocation", [], ["Idee regalo · Route 66"]],
      ]),
    ).toEqual([
      { field: "price", from: "5.00", to: "10.00" },
      { field: "material", from: null, to: "Aluminium" },
      { field: "quantity", from: "3", to: null },
      { field: "secondLocation", from: null, to: "Idee regalo · Route 66" },
    ]);
  });
});

describe("reading the log", () => {
  it("filters by user and type, pages the results and reads the details back", async () => {
    db.adminActivity.count.mockResolvedValue(120);
    db.adminActivity.findMany.mockResolvedValue([
      {
        id: "a1",
        createdAt: new Date("2026-12-02T10:00:00Z"),
        actorName: "Flavio",
        actorEmail: "pfdeco@example.com",
        action: "product.update",
        targetType: "product",
        targetId: "PFD-23",
        targetLabel: "POP Toki Doki",
        details: { changes: [{ field: "price", from: "5.00", to: "10.00" }, { bad: true }], photos: 2 },
      },
    ]);
    const result = await listAdminActivities({ actorName: "Flavio", group: "products", page: 2 });
    expect(db.adminActivity.findMany).toHaveBeenCalledWith({
      where: { actorName: "Flavio", OR: [{ action: { startsWith: "product." } }] },
      orderBy: { createdAt: "desc" },
      skip: ACTIVITY_PAGE_SIZE,
      take: ACTIVITY_PAGE_SIZE,
    });
    expect(result).toMatchObject({ total: 120, page: 2, pageCount: 3 });
    expect(result.entries[0]).toMatchObject({
      createdAt: "2026-12-02T10:00:00.000Z",
      changes: [{ field: "price", from: "5.00", to: "10.00" }],
      facts: { photos: "2" },
    });
  });

  it("keeps the page inside the range and accepts only known groups", async () => {
    db.adminActivity.count.mockResolvedValue(0);
    db.adminActivity.findMany.mockResolvedValue([]);
    expect((await listAdminActivities({ page: 9 })).page).toBe(1);
    expect(isActivityGroup("access")).toBe(true);
    expect(isActivityGroup("toString")).toBe(false);
  });

  it("deletes entries older than a year", async () => {
    db.adminActivity.deleteMany.mockResolvedValue({ count: 0 });
    await purgeOldActivities(new Date("2026-12-02T00:00:00Z"));
    expect(db.adminActivity.deleteMany).toHaveBeenCalledWith({
      where: { createdAt: { lt: new Date("2025-12-02T00:00:00Z") } },
    });
  });
});
