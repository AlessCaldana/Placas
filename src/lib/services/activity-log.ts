// Activity log of the panel: who did what and when. Written by the admin API
// routes after each change succeeds; read only by a SUPERADMIN (/admin/attivita).
// Recording never breaks the action it describes: errors are logged and ignored.
import type { Prisma } from "@/generated/prisma/client";
import { getDb, isDatabaseConfigured } from "@/lib/db";

export const activityActions = [
  "product.create",
  "product.update",
  "product.delete",
  "product.image",
  "category.create",
  "category.update",
  "category.delete",
  "settings.update",
  "maintenance.update",
  "review.status",
  "review.delete",
  "shipment.save",
  "shipment.undo",
  "user.create",
  "user.update",
  "account.password",
  "auth.login",
  "auth.loginFailed",
  "auth.logout",
] as const;
export type ActivityAction = (typeof activityActions)[number];

/** Filters of the activity page, each matching a family of actions. */
export const activityGroups = {
  products: ["product."],
  categories: ["category."],
  orders: ["shipment."],
  reviews: ["review."],
  settings: ["settings.", "maintenance."],
  access: ["auth.", "account.", "user."],
} as const;
export type ActivityGroup = keyof typeof activityGroups;

export function isActivityGroup(value: unknown): value is ActivityGroup {
  return typeof value === "string" && Object.hasOwn(activityGroups, value);
}

/** One field that changed: `null` means empty. */
export type ActivityChange = { field: string; from: string | null; to: string | null };

export type ActivityDetails = {
  changes?: ActivityChange[];
  [key: string]: string | number | boolean | null | ActivityChange[] | undefined;
};

/** Who did it. Development and bootstrap identities have no account row. */
export type ActivityActor = { id: string; name: string; email: string; dev: boolean; bootstrap: boolean };

export type ActivityTarget = { type: string; id?: string | null; label?: string | null };

/** Entries older than this are deleted when the activity page is opened. */
export const ACTIVITY_RETENTION_DAYS = 365;
export const ACTIVITY_PAGE_SIZE = 50;

const clip = (value: string, max: number) => (value.length > max ? `${value.slice(0, max - 1)}…` : value);

export async function recordAdminActivity(
  actor: ActivityActor,
  action: ActivityAction,
  target?: ActivityTarget,
  details?: ActivityDetails,
): Promise<void> {
  if (!isDatabaseConfigured()) return;
  try {
    await getDb().adminActivity.create({
      data: {
        actorId: actor.dev || actor.bootstrap ? null : actor.id,
        actorName: clip(actor.name.trim() || "—", 120),
        actorEmail: actor.email ? clip(actor.email, 254) : null,
        action,
        targetType: target?.type ?? null,
        targetId: target?.id ? clip(target.id, 64) : null,
        targetLabel: target?.label ? clip(target.label, 200) : null,
        ...(details ? { details: details as Prisma.InputJsonValue } : {}),
      },
    });
  } catch (error) {
    console.error("admin_activity_record_failed", { action, error });
  }
}

type Comparable = string | number | boolean | null | undefined | readonly string[];

function asText(value: Comparable): string | null {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) return value.length ? value.join(", ") : null;
  const text = String(value).trim();
  return text ? clip(text, 300) : null;
}

/** The fields whose value changed, as text (empty values become null). */
export function diffValues(pairs: readonly (readonly [field: string, before: Comparable, after: Comparable])[]): ActivityChange[] {
  return pairs.flatMap(([field, before, after]) => {
    const from = asText(before);
    const to = asText(after);
    return from === to ? [] : [{ field, from, to }];
  });
}

export type ActivityEntry = {
  id: string;
  createdAt: string;
  actorName: string;
  actorEmail: string | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  targetLabel: string | null;
  changes: ActivityChange[];
  /** Other details (status, carrier, enabled…), as text. */
  facts: Record<string, string>;
};

function toEntry(row: {
  id: string;
  createdAt: Date;
  actorName: string;
  actorEmail: string | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  targetLabel: string | null;
  details: Prisma.JsonValue;
}): ActivityEntry {
  const details = row.details && typeof row.details === "object" && !Array.isArray(row.details) ? row.details : {};
  const changes = Array.isArray(details.changes)
    ? details.changes.flatMap((change) =>
        change && typeof change === "object" && !Array.isArray(change) && typeof change.field === "string"
          ? [{
              field: change.field,
              from: typeof change.from === "string" ? change.from : null,
              to: typeof change.to === "string" ? change.to : null,
            }]
          : [],
      )
    : [];
  const facts = Object.fromEntries(
    Object.entries(details).flatMap(([key, value]) =>
      key !== "changes" && (typeof value === "string" || typeof value === "number" || typeof value === "boolean")
        ? [[key, String(value)]]
        : [],
    ),
  );
  return {
    id: row.id,
    createdAt: row.createdAt.toISOString(),
    actorName: row.actorName,
    actorEmail: row.actorEmail,
    action: row.action,
    targetType: row.targetType,
    targetId: row.targetId,
    targetLabel: row.targetLabel,
    changes,
    facts,
  };
}

export async function listAdminActivities(filters: {
  actorName?: string | null;
  group?: ActivityGroup | null;
  page?: number;
}): Promise<{ entries: ActivityEntry[]; total: number; page: number; pageCount: number }> {
  const where: Prisma.AdminActivityWhereInput = {
    ...(filters.actorName ? { actorName: filters.actorName } : {}),
    ...(filters.group
      ? { OR: activityGroups[filters.group].map((prefix) => ({ action: { startsWith: prefix } })) }
      : {}),
  };
  const db = getDb();
  const total = await db.adminActivity.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / ACTIVITY_PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.floor(filters.page ?? 1)), pageCount);
  const rows = await db.adminActivity.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * ACTIVITY_PAGE_SIZE,
    take: ACTIVITY_PAGE_SIZE,
  });
  return { entries: rows.map(toEntry), total, page, pageCount };
}

/** Names that appear in the log, for the "user" filter. */
export async function listActivityActorNames(): Promise<string[]> {
  const rows = await getDb().adminActivity.groupBy({ by: ["actorName"], orderBy: { actorName: "asc" } });
  return rows.map((row) => row.actorName);
}

/** Deletes entries older than ACTIVITY_RETENTION_DAYS. */
export async function purgeOldActivities(now = new Date()): Promise<void> {
  const limit = new Date(now.getTime() - ACTIVITY_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  await getDb().adminActivity.deleteMany({ where: { createdAt: { lt: limit } } });
}
