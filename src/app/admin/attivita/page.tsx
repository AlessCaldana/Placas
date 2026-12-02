import Link from "next/link";
import { AdminHeader, PreviewBanner } from "@/components/admin/AdminHeader";
import { requireAdminPage } from "@/lib/admin-auth";
import { isDatabaseConfigured } from "@/lib/db";
import { getRequestLocale } from "@/lib/locale";
import {
  activityGroups,
  isActivityGroup,
  listActivityActorNames,
  listAdminActivities,
  purgeOldActivities,
  type ActivityChange,
  type ActivityEntry,
  type ActivityGroup,
} from "@/lib/services/activity-log";
import { translate } from "@/messages";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

/** Values stored as codes, shown with the existing panel texts. */
const valueKeys: Record<string, Record<string, string>> = {
  status: {
    draft: "admin.status.draft",
    published: "admin.status.published",
    unavailable: "admin.status.unavailable",
    approved: "admin.reviews.statusApproved",
    hidden: "admin.reviews.statusHidden",
    pending: "admin.reviews.statusPending",
  },
  role: { SUPERADMIN: "admin.role.SUPERADMIN", ADMIN: "admin.role.ADMIN" },
  enabled: { true: "admin.activity.on", false: "admin.activity.off" },
  reason: { wrong_password: "admin.activity.reason.wrong_password", inactive: "admin.activity.reason.inactive" },
};

export default async function ActivityPage({ searchParams }: { searchParams: SearchParams }) {
  // Only a SUPERADMIN gets here; an ADMIN is sent back to /admin.
  await requireAdminPage({ role: "SUPERADMIN" });
  const locale = await getRequestLocale();
  const t = (key: string) => translate(locale, key);
  const params = await searchParams;
  const actorName = first(params.utente).trim() || null;
  const groupParam = first(params.tipo);
  const group: ActivityGroup | null = isActivityGroup(groupParam) ? groupParam : null;
  const requestedPage = Number.parseInt(first(params.pagina), 10);

  let result: Awaited<ReturnType<typeof listAdminActivities>> | null = null;
  let actorNames: string[] = [];
  let databaseError = false;
  if (isDatabaseConfigured()) {
    try {
      await purgeOldActivities().catch(() => undefined);
      [result, actorNames] = await Promise.all([
        listAdminActivities({ actorName, group, page: Number.isFinite(requestedPage) ? requestedPage : 1 }),
        listActivityActorNames(),
      ]);
    } catch {
      databaseError = true;
    }
  }

  const dateFormat = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Brussels",
  });
  const label = (key: string, fallback: string) => {
    const text = t(key);
    return text === key ? fallback : text;
  };
  const showValue = (field: string, value: string | null) => {
    if (value === null) return t("admin.activity.empty.value");
    const key = valueKeys[field]?.[value];
    return key ? t(key) : value;
  };
  const pageHref = (page: number) => {
    const query = new URLSearchParams();
    if (actorName) query.set("utente", actorName);
    if (group) query.set("tipo", group);
    if (page > 1) query.set("pagina", String(page));
    const text = query.toString();
    return text ? `/admin/attivita?${text}` : "/admin/attivita";
  };

  return (
    <div className="activity-page">
      <AdminHeader title={t("admin.activity.title")} subtitle={t("admin.activity.subtitle")} />
      {!isDatabaseConfigured() && <PreviewBanner />}
      {databaseError && <p className="field-error" role="alert">{t("admin.database.unavailable")}</p>}

      <form className="admin-card activity-filters" method="get" action="/admin/attivita">
        <label>
          {t("admin.activity.filterUser")}
          <select name="utente" defaultValue={actorName ?? ""}>
            <option value="">{t("admin.activity.allUsers")}</option>
            {actorNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("admin.activity.filterType")}
          <select name="tipo" defaultValue={group ?? ""}>
            <option value="">{t("admin.activity.allTypes")}</option>
            {(Object.keys(activityGroups) as ActivityGroup[]).map((key) => (
              <option key={key} value={key}>
                {t(`admin.activity.group.${key}`)}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn btn-dark">
          {t("admin.activity.filter")}
        </button>
        <p className="activity-retention">{t("admin.activity.retention")}</p>
      </form>

      {result && result.entries.length === 0 && <p className="admin-card activity-empty">{t("admin.activity.empty")}</p>}

      {result && result.entries.length > 0 && (
        <section className="admin-card table-card" aria-label={t("admin.activity.title")}>
          <p className="activity-count">{t("admin.activity.count").replace("{n}", String(result.total))}</p>
          <ol className="activity-list">
            {result.entries.map((entry) => (
              <ActivityItem
                key={entry.id}
                entry={entry}
                when={dateFormat.format(new Date(entry.createdAt))}
                actionText={label(`admin.activity.action.${entry.action}`, entry.action)}
                fieldLabel={(field) => label(`admin.activity.field.${field}`, field)}
                showValue={showValue}
                noChanges={t("admin.activity.noChanges")}
              />
            ))}
          </ol>
          {result.pageCount > 1 && (
            <nav className="activity-pages" aria-label={t("admin.activity.page").replace("{page}", String(result.page)).replace("{count}", String(result.pageCount))}>
              {result.page > 1 ? <Link href={pageHref(result.page - 1)}>← {t("admin.activity.previous")}</Link> : <span />}
              <span>
                {t("admin.activity.page").replace("{page}", String(result.page)).replace("{count}", String(result.pageCount))}
              </span>
              {result.page < result.pageCount ? <Link href={pageHref(result.page + 1)}>{t("admin.activity.next")} →</Link> : <span />}
            </nav>
          )}
        </section>
      )}
    </div>
  );
}

function ActivityItem({
  entry,
  when,
  actionText,
  fieldLabel,
  showValue,
  noChanges,
}: {
  entry: ActivityEntry;
  when: string;
  actionText: string;
  fieldLabel: (field: string) => string;
  showValue: (field: string, value: string | null) => string;
  noChanges: string;
}) {
  const isFailure = entry.action === "auth.loginFailed";
  const isDelete = entry.action.endsWith(".delete");
  const facts = Object.entries(entry.facts);
  const isEdit = entry.action.endsWith(".update") && entry.action !== "maintenance.update";
  return (
    <li className={`activity-item${isFailure ? " activity-warning" : ""}${isDelete ? " activity-delete" : ""}`}>
      <div className="activity-head">
        <time dateTime={entry.createdAt}>{when}</time>
        <b className="activity-actor" title={entry.actorEmail ?? undefined}>
          {entry.actorName}
        </b>
        <span className="activity-action">{actionText}</span>
        {(entry.targetLabel || entry.targetId) && (
          <span className="activity-target">
            {entry.targetLabel ?? ""}
            {entry.targetType === "product" && entry.targetId && <code>{entry.targetId}</code>}
          </span>
        )}
      </div>
      {(entry.changes.length > 0 || facts.length > 0) && (
        <ul className="activity-details">
          {entry.changes.map((change: ActivityChange) => (
            <li key={change.field}>
              <span>{fieldLabel(change.field)}:</span>{" "}
              {change.from !== null && (
                <>
                  <del>{showValue(change.field, change.from)}</del> →{" "}
                </>
              )}
              <ins>{showValue(change.field, change.to)}</ins>
            </li>
          ))}
          {facts.map(([field, value]) => (
            <li key={field}>
              <span>{fieldLabel(field)}:</span> {showValue(field, value)}
            </li>
          ))}
        </ul>
      )}
      {isEdit && entry.changes.length === 0 && facts.length === 0 && <p className="activity-none">{noChanges}</p>}
    </li>
  );
}
