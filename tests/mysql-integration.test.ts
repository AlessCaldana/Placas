// Runs against a real MySQL/MariaDB test database, only when TEST_MYSQL_URL is set:
//   TEST_MYSQL_URL="mysql://user:pass@localhost:3306/placa_mysql" npx vitest run tests/mysql-integration.test.ts
// Never point it at the real shop database: it creates and deletes DEMO- rows.
import { randomUUID } from "node:crypto";
import type Stripe from "stripe";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_MYSQL_URL;

describe.skipIf(!url)("MySQL/MariaDB database", () => {
  const tag = randomUUID().slice(0, 8);
  const cleanup: Array<() => Promise<unknown>> = [];

  beforeAll(() => {
    process.env.DATABASE_URL = url;
  });

  /** Deletes the given categories leaves first (MySQL cannot filter a DELETE on its own table). */
  async function deleteCategoryTree(ids: string[]) {
    const { getDb } = await import("@/lib/db");
    const db = getDb();
    for (let round = 0; round < 4; round += 1) {
      const rows = await db.category.findMany({
        where: { id: { in: ids } },
        select: { id: true, _count: { select: { children: true } } },
      });
      if (!rows.length) return;
      for (const row of rows) {
        if (row._count.children === 0) await db.category.delete({ where: { id: row.id } });
      }
    }
    throw new Error("DEMO categories left in the test database");
  }

  afterAll(async () => {
    const failures: unknown[] = [];
    for (const step of cleanup.reverse()) await step().catch((error: unknown) => failures.push(error));
    const { getDb } = await import("@/lib/db");
    await getDb().$disconnect();
    expect(failures).toEqual([]);
  });

  it("rejects a duplicate category ignoring case and accents", async () => {
    const { createAdminCategory, deleteAdminCategory } = await import("@/lib/services/categories");
    const category = await createAdminCategory({ name: `DEMO Música ${tag}`, parentId: null, active: true });
    cleanup.push(() => deleteAdminCategory(category.id));
    await expect(
      createAdminCategory({ name: `demo musica ${tag.toUpperCase()}`, parentId: null, active: true }),
    ).rejects.toThrow("category_exists");
  });

  it("keeps a 3-level tree: depth limit, inherited flags, translations and hidden branches", async () => {
    const { getDb } = await import("@/lib/db");
    const categories = await import("@/lib/services/categories");
    const db = getDb();
    const created: string[] = [];
    cleanup.push(() => deleteCategoryTree(created));
    const make = async (name: string, parentId: string | null, extra: { countsAsItems?: boolean } = {}) => {
      const category = await categories.createAdminCategory({ name, parentId, active: true, ...extra });
      created.push(category.id);
      return category;
    };

    const root = await make(`DEMO Idées ${tag}`, null, { countsAsItems: true });
    const child = await make("DEMO Plaques 20x30 cm", root.id);
    const leaf = await make("DEMO Voitures", child.id);
    expect([root.depth, child.depth, leaf.depth]).toEqual([1, 2, 3]);
    expect(leaf).toMatchObject({ countsAsItems: false, effectiveCountsAsItems: true });
    await expect(categories.createAdminCategory({ name: "DEMO 4", parentId: leaf.id, active: true }))
      .rejects.toMatchObject({ code: "category_too_deep" });

    // Translations: create, read per locale, delete when sent empty.
    const translated = await categories.updateAdminCategory(leaf.id, {
      translations: { it: "DEMO Auto", en: "DEMO Cars", de: "" },
    });
    expect(translated?.translations).toEqual({ it: "DEMO Auto", fr: "", es: "", en: "DEMO Cars", nl: "", de: "" });
    const publicIt = await categories.listPublicCategories("it");
    expect(publicIt.find((category) => category.id === leaf.id)).toEqual({
      id: leaf.id,
      name: "DEMO Auto",
      parentId: child.id,
      depth: 3,
      countsAsItems: true,
    });
    expect((await categories.listPublicCategories("fr")).find((category) => category.id === leaf.id)?.name)
      .toBe("DEMO Voitures");
    const cleared = await categories.updateAdminCategory(leaf.id, { translations: { en: "" } });
    expect(cleared?.translations.en).toBe("");
    expect(await db.categoryTranslation.count({ where: { categoryId: leaf.id } })).toBe(1);

    // Hiding the middle level hides everything below it.
    await categories.setAdminCategoryActive(child.id, false);
    const hidden = (await categories.listPublicCategories("it")).map((category) => category.id);
    expect(hidden).toContain(root.id);
    expect(hidden).not.toContain(child.id);
    expect(hidden).not.toContain(leaf.id);
    await categories.setAdminCategoryActive(child.id, true);

    // Moves: no cycles, no 4th level, no sibling with the same name; slugs follow the parent.
    await expect(categories.updateAdminCategory(root.id, { parentId: leaf.id }))
      .rejects.toMatchObject({ code: "category_cycle" });
    await expect(categories.updateAdminCategory(root.id, { parentId: root.id }))
      .rejects.toMatchObject({ code: "category_cycle" });
    const otherRoot = await make(`DEMO Autre ${tag}`, null);
    const otherChild = await make("DEMO Sous", otherRoot.id);
    await expect(categories.updateAdminCategory(child.id, { parentId: otherChild.id }))
      .rejects.toMatchObject({ code: "category_too_deep" });
    await expect(categories.updateAdminCategory(child.id, { parentId: randomUUID() }))
      .rejects.toMatchObject({ code: "category_parent_not_found" });
    const clash = await make("demo plaques 20X30 CM", otherRoot.id);
    await expect(categories.updateAdminCategory(child.id, { parentId: otherRoot.id }))
      .rejects.toMatchObject({ code: "category_exists" });
    await db.category.delete({ where: { id: clash.id } });
    const moved = await categories.updateAdminCategory(child.id, { parentId: otherRoot.id });
    expect(moved).toMatchObject({ parentId: otherRoot.id, depth: 2, effectiveCountsAsItems: false });
    const slugs = await db.category.findMany({
      where: { id: { in: [otherRoot.id, child.id, leaf.id] } },
      select: { id: true, slug: true },
    });
    const slugOf = (id: string) => slugs.find((row) => row.id === id)!.slug;
    expect(slugOf(child.id).startsWith(`${slugOf(otherRoot.id)}-`)).toBe(true);
    expect(slugOf(leaf.id).startsWith(`${slugOf(child.id)}-`)).toBe(true);
    // Moving to the root with the name of another root clashes; with a free name it works.
    await expect(categories.updateAdminCategory(leaf.id, { parentId: null, name: `demo idees ${tag}` }))
      .rejects.toMatchObject({ code: "category_exists" });
    const promoted = await categories.updateAdminCategory(leaf.id, { parentId: null, name: `DEMO Voitures ${tag}` });
    expect(promoted).toMatchObject({ parentId: null, depth: 1, name: `DEMO Voitures ${tag}` });
    const promotedSlug = (await db.category.findUniqueOrThrow({ where: { id: leaf.id } })).slug;
    expect(promotedSlug).toBe(`demo-voitures-${tag}`);
    expect(await categories.updateAdminCategory(randomUUID(), { active: true })).toBeNull();
  }, 30_000);

  it("saves a product by categoryId without touching categories and lists it with its branch", async () => {
    const { getDb } = await import("@/lib/db");
    const categories = await import("@/lib/services/categories");
    const products = await import("@/lib/services/products");
    const db = getDb();
    const created: string[] = [];
    const referenceCode = `DEMO-CAT-${tag}`;
    const placeholderBefore = await db.category.findFirst({ where: { name: "__draft__", parentId: null } });
    cleanup.push(async () => {
      await db.product.deleteMany({ where: { referenceCode: { startsWith: `DEMO-CAT-${tag}` } } });
      const placeholder = await db.category.findFirst({ where: { name: "__draft__", parentId: null } });
      if (!placeholderBefore && placeholder && !(await db.product.count({ where: { categoryId: placeholder.id } }))) {
        await db.category.delete({ where: { id: placeholder.id } });
      }
      await deleteCategoryTree(created);
    });
    const make = async (name: string, parentId: string | null, countsAsItems = false) => {
      const category = await categories.createAdminCategory({ name, parentId, active: true, countsAsItems });
      created.push(category.id);
      return category;
    };
    const root = await make(`DEMO Plaques ${tag}`, null, true);
    const child = await make("DEMO 20x30", root.id);
    const leaf = await make("DEMO Route 66", child.id);
    await categories.updateAdminCategory(leaf.id, { translations: { it: "DEMO Strada 66" } });
    const before = await db.category.findMany({
      where: { id: { in: created } },
      select: { id: true, name: true, parentId: true, slug: true },
      orderBy: { id: "asc" },
    });

    const { parseNewProductInput } = await import("@/lib/validators/product");
    const parsed = parseNewProductInput({
      referenceCode,
      name: "DEMO targa",
      categoryId: leaf.id,
      size: "20 × 30 cm",
      price: "12",
      status: "PUBLISHED",
    });
    if (!parsed.ok) throw new Error("invalid test product");
    const saved = await products.createAdminProduct(parsed.data);
    expect(saved.category).toBe(`DEMO Plaques ${tag} · DEMO 20x30 · DEMO Route 66`);
    const details = await products.getAdminProduct(referenceCode);
    expect(details).toMatchObject({
      categoryId: leaf.id,
      categoryPath: [`DEMO Plaques ${tag}`, "DEMO 20x30", "DEMO Route 66"],
    });
    // Saving again under the middle level keeps the tree as it was.
    await products.updateAdminProduct(referenceCode, { ...parsed.data, categoryId: child.id });
    expect((await products.getAdminProduct(referenceCode))?.categoryId).toBe(child.id);
    await products.updateAdminProduct(referenceCode, parsed.data);
    const after = await db.category.findMany({
      where: { id: { in: created } },
      select: { id: true, name: true, parentId: true, slug: true },
      orderBy: { id: "asc" },
    });
    expect(after).toEqual(before);

    const listed = (await products.listPublicProducts("it")).find((product) => product.referenceCode === referenceCode);
    expect(listed).toMatchObject({
      categoryIds: [leaf.id, child.id, root.id],
      path: `DEMO Plaques ${tag} · DEMO 20x30 · DEMO Strada 66`,
      countsAsItems: true,
    });
    expect(listed?.searchText).toContain("DEMO Strada 66");
    await categories.setAdminCategoryActive(root.id, false);
    const hidden = await products.listPublicProducts("it");
    expect(hidden.some((product) => product.referenceCode === referenceCode)).toBe(false);
    expect(await products.listFeaturedProductIds(1000)).not.toContain(listed?.id);
    await categories.setAdminCategoryActive(root.id, true);

    await expect(
      products.updateAdminProduct(referenceCode, { ...parsed.data, categoryId: randomUUID() }),
    ).rejects.toMatchObject({ code: "category_not_found" });

    // A draft without category still goes to the internal placeholder.
    const draft = parseNewProductInput({ referenceCode: `${referenceCode}-D`, status: "DRAFT" });
    if (!draft.ok) throw new Error("invalid test draft");
    expect((await products.createAdminProduct(draft.data)).category).toBe("—");
    expect((await products.getAdminProduct(`${referenceCode}-D`))?.categoryId).toBeNull();
    expect((await categories.listAdminCategories()).some((category) => category.name === "__draft__")).toBe(false);
  }, 30_000);

  it("stores dates in UTC and changes a password with a new session version", async () => {
    const { getDb } = await import("@/lib/db");
    const { changeOwnPassword, createAdminUser, updateAdminUser } = await import("@/lib/services/admin-users");
    const password = `Demo-pass-${tag}-123`;
    const user = await createAdminUser({
      email: `demo-mysql-${tag}@example.com`,
      name: "DEMO MySQL",
      role: "ADMIN",
      password,
    });
    cleanup.push(() => getDb().adminUser.delete({ where: { id: user.id } }));

    const stored = await getDb().adminUser.findUniqueOrThrow({ where: { id: user.id } });
    expect(Math.abs(stored.createdAt.getTime() - Date.now())).toBeLessThan(60_000);
    const [raw] = await getDb().$queryRaw<Array<{ drift: bigint | number }>>`
      SELECT TIMESTAMPDIFF(SECOND, createdAt, UTC_TIMESTAMP()) AS drift FROM admin_users WHERE id = ${user.id}`;
    expect(Math.abs(Number(raw.drift))).toBeLessThan(60);

    // Serializable transaction path.
    await updateAdminUser("dev", user.id, { name: "DEMO MySQL 2" });

    const result = await changeOwnPassword(user.id, password, `${password}-new`);
    expect(result).toEqual({ sessionVersion: stored.sessionVersion + 1 });
    const after = await getDb().adminUser.findUniqueOrThrow({ where: { id: user.id } });
    expect(after.sessionVersion).toBe(stored.sessionVersion + 1);
    await expect(changeOwnPassword(user.id, password, `${password}-again`)).rejects.toThrow();
  });

  it("saves and reads maintenance mode, restoring the previous settings afterwards", async () => {
    const { getDb } = await import("@/lib/db");
    const { readMaintenanceState, setMaintenanceState } = await import("@/lib/services/maintenance");
    const db = getDb();
    const previous = await db.siteSetting.findUnique({
      where: { id: "default" },
      select: { maintenanceMode: true, maintenanceMessage: true },
    });
    cleanup.push(() =>
      previous
        ? db.siteSetting.update({ where: { id: "default" }, data: previous })
        : db.siteSetting.deleteMany({ where: { id: "default" } }),
    );

    const message = `DEMO manutenzione ${tag} è`;
    expect(await setMaintenanceState({ enabled: true, message })).toEqual({ enabled: true, message });
    expect(await readMaintenanceState()).toEqual({ enabled: true, message });
    expect(await setMaintenanceState({ enabled: false, message: "" })).toEqual({ enabled: false, message: "" });
    const stored = await db.siteSetting.findUniqueOrThrow({ where: { id: "default" } });
    expect(stored.maintenanceMessage).toBeNull();
    expect(stored.name.length).toBeGreaterThan(0);
  });

  it("marks a paid order once, discounts stock and keeps the address JSON", async () => {
    const { getDb } = await import("@/lib/db");
    const { fulfillPaidSession } = await import("@/lib/services/orders");
    const db = getDb();
    const category = await db.category.create({ data: { slug: `demo-mysql-${tag}`, name: `DEMO ${tag}` } });
    cleanup.push(() => db.category.delete({ where: { id: category.id } }));
    const product = await db.product.create({
      data: {
        referenceCode: `DEMO-MYSQL-${tag}`,
        name: "DEMO placa",
        categoryId: category.id,
        size: "20 × 30 cm",
        price: "5.00",
        quantity: 1,
        status: "PUBLISHED",
      },
    });
    cleanup.push(() => db.product.delete({ where: { id: product.id } }));

    const makeOrder = async (suffix: string) => {
      const order = await db.order.create({
        data: {
          orderNumber: `PL-T${tag.slice(0, 4).toUpperCase()}${suffix}`,
          stripeSessionId: `cs_test_demo_mysql_${tag}_${suffix}`,
          country: "IT",
          itemCount: 1,
          productsCents: 500,
          shippingCents: 0,
          platformFeeCents: 0,
          applicationFeeCents: 0,
          totalCents: 500,
          items: {
            create: [{ productId: product.id, referenceCode: product.referenceCode, name: "DEMO placa", unitPriceCents: 500, quantity: 1 }],
          },
        },
      });
      cleanup.push(() => db.order.delete({ where: { id: order.id } }));
      return order;
    };
    const session = (order: { id: string; stripeSessionId: string | null }) =>
      ({
        id: order.stripeSessionId,
        mode: "payment",
        payment_status: "paid",
        amount_total: 500,
        currency: "eur",
        metadata: { orderId: order.id },
        payment_intent: "pi_demo",
        customer_details: { email: "demo@example.com", name: "Demo Buyer", phone: null, tax_ids: [] },
        collected_information: {
          shipping_details: { name: "Demo Buyer", address: { line1: "Via Roma 1", city: "Milano", postal_code: "20100", country: "IT", line2: null, state: null } },
        },
      }) as unknown as Stripe.Checkout.Session;

    const first = await makeOrder("1");
    await fulfillPaidSession(session(first));
    await fulfillPaidSession(session(first)); // Stripe retries: no second discount.
    const paid = await db.order.findUniqueOrThrow({ where: { id: first.id } });
    expect(paid.status).toBe("PAID");
    expect(paid.shippingAddress).toMatchObject({ line1: "Via Roma 1", city: "Milano" });
    expect((await db.product.findUniqueOrThrow({ where: { id: product.id } })).quantity).toBe(0);

    const second = await makeOrder("2");
    await fulfillPaidSession(session(second));
    const review = await db.order.findUniqueOrThrow({ where: { id: second.id } });
    expect(review.status).toBe("NEEDS_REVIEW");
    expect(review.reviewReason).toBe(`stock:${product.referenceCode}`);
  });
});
