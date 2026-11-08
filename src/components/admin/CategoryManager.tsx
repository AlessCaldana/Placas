"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useLocale } from "@/components/ui/LocaleProvider";
import {
  compareCategoryNames,
  fromAdminCategory,
  initialCategories,
  nextLocalCatId,
  type Cat,
  type NewCat,
} from "@/lib/categories";
import {
  categoryPath,
  childrenOf,
  descendantIdsOf,
  searchVisibleIds,
} from "@/lib/category-navigation";
import { matchesMultilingualSearch } from "@/lib/search";
import type { AdminCategory } from "@/lib/services/categories";
import { AdminHeader, PreviewBanner } from "./AdminHeader";
import { CategoryDialog, type CategoryDialogHandle } from "./CategoryDialog";
import {
  categoryErrorMessageKey,
  createCategoryRequest,
  updateCategoryRequest,
  type CategoryPatch,
} from "./category-api";

/** Categories in tree order: each root followed by its children and their themes. */
function treeOrder(cats: Cat[]): Cat[] {
  const walk = (parentId: string | null): Cat[] =>
    childrenOf(parentId, cats)
      .sort(compareCategoryNames)
      .flatMap((cat) => [cat, ...walk(cat.id)]);
  return walk(null);
}

export function CategoryManager({
  initialDatabaseCategories,
  databaseConfigured,
  databaseError,
}: {
  initialDatabaseCategories: AdminCategory[] | null;
  databaseConfigured: boolean;
  databaseError: boolean;
}) {
  const [cats, setCats] = useState<Cat[]>(() =>
    initialDatabaseCategories ? initialDatabaseCategories.map(fromAdminCategory) : initialCategories(),
  );
  const [search, setSearch] = useState("");
  // Subcategories (level 2) whose themes are listed.
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const [busyCategoryId, setBusyCategoryId] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState("");
  const dialog = useRef<CategoryDialogHandle>(null);
  const deleteDialog = useRef<HTMLDialogElement>(null);
  const [categoryToDelete, setCategoryToDelete] = useState("");
  const [deletingCategory, setDeletingCategory] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const { t } = useLocale();
  const searching = Boolean(search.trim());
  // While searching: the matching categories (base name or any translation), their
  // ancestors and everything inside them.
  const visibleIds = searching
    ? searchVisibleIds(cats, (cat) =>
        matchesMultilingualSearch(search, cat.name, ...Object.values(cat.translations).filter(Boolean)),
      )
    : null;
  const children = (parentId: string | null) =>
    childrenOf(parentId, cats)
      .filter((cat) => !visibleIds || visibleIds.has(cat.id))
      .sort(compareCategoryNames);
  const visibleTops = children(null);

  function replaceCat(saved: Cat) {
    setCats((current) => current.map((item) => (item.id === saved.id ? saved : item)));
  }

  function expand(id: string) {
    setExpanded((current) => new Set(current).add(id));
  }

  async function toggle(cat: Cat) {
    if (databaseError || busyCategoryId === cat.id) return;
    const active = !cat.active;
    setMutationError("");
    if (!databaseConfigured) {
      replaceCat({ ...cat, active });
      return;
    }
    setBusyCategoryId(cat.id);
    try {
      replaceCat(await updateCategoryRequest(cat.id, { active }));
    } catch (error) {
      setMutationError(t(categoryErrorMessageKey(error)));
    } finally {
      setBusyCategoryId(null);
    }
  }

  async function addCategory(category: NewCat) {
    setMutationError("");
    if (databaseError) throw new Error("category_save_failed");
    const saved = databaseConfigured
      ? await createCategoryRequest(category)
      : { ...category, id: nextLocalCatId(cats) };
    setCats((current) => [...current, saved]);
    if (saved.parentId) expand(saved.parentId);
  }

  async function updateCategory(id: string, patch: CategoryPatch) {
    setMutationError("");
    if (databaseError) throw new Error("category_save_failed");
    const current = cats.find((cat) => cat.id === id);
    if (!current) throw new Error("category_not_found");
    const saved = databaseConfigured
      ? await updateCategoryRequest(id, patch)
      : {
          ...current,
          ...patch,
          translations: { ...current.translations, ...patch.translations },
        };
    replaceCat(saved);
    if (saved.parentId) expand(saved.parentId);
  }

  async function deleteSelectedCategory() {
    const selected = cats.find((category) => category.id === categoryToDelete);
    if (!selected) {
      setDeleteError(t("admin.categories.deleteRequired"));
      return;
    }
    setDeletingCategory(true);
    setDeleteError("");
    try {
      if (databaseConfigured) {
        const response = await fetch(
          `/api/admin/categories/${encodeURIComponent(selected.id)}`,
          { method: "DELETE" },
        );
        if (!response.ok) {
          const result = (await response.json().catch(() => ({}))) as { error?: string };
          setDeleteError(
            result.error === "category_in_use"
              ? t("admin.categories.inUse")
              : t("admin.categories.deleteFailed"),
          );
          return;
        }
      } else if (descendantIdsOf(selected.id, cats).size > 0) {
        setDeleteError(t("admin.categories.inUse"));
        return;
      }
      setCats((current) => current.filter((category) => category.id !== selected.id));
      deleteDialog.current?.close();
      setCategoryToDelete("");
    } catch {
      setDeleteError(t("admin.categories.deleteFailed"));
    } finally {
      setDeletingCategory(false);
    }
  }

  function childCount(count: number) {
    return `${count} ${t(count === 1 ? "admin.categories.subcategory" : "admin.categories.subcategories")}`;
  }

  const Switch = ({ cat }: { cat: Cat }) => (
    <button
      type="button"
      role="switch"
      aria-checked={cat.active}
      aria-label={`${t(cat.active ? "admin.categories.switchOff" : "admin.categories.switchOn")} ${cat.name}`}
      className={cat.active ? "switch on" : "switch"}
      disabled={databaseError || busyCategoryId === cat.id}
      onClick={() => void toggle(cat)}
    />
  );

  const EditButton = ({ cat }: { cat: Cat }) => {
    const label = t("admin.categories.editLabel").replace("{name}", cat.name);
    return (
      <button
        type="button"
        className="tree-icon-button"
        aria-label={label}
        title={label}
        disabled={databaseError}
        onClick={() => dialog.current?.edit(cat.id)}
      >
        <Icon name="edit" size={16} />
      </button>
    );
  };

  /** "Articoli" badge: own flag, or inherited from a category above. */
  const ItemsBadge = ({ cat }: { cat: Cat }) => {
    if (cat.countsAsItems) {
      return <span className="tree-badge">{t("admin.categories.itemsBadge")}</span>;
    }
    if (categoryPath(cat.id, cats).some((item) => item.countsAsItems)) {
      return <span className="tree-badge is-inherited">{t("admin.categories.itemsInheritedBadge")}</span>;
    }
    return null;
  };

  return (
    <>
      <AdminHeader
        title={t("admin.categories.title")}
        subtitle={t("admin.categories.subtitle")}
        action={
          <div className="category-header-actions">
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                setCategoryToDelete("");
                setDeleteError("");
                deleteDialog.current?.showModal();
              }}
              disabled={databaseError || cats.length === 0}
            >
              {t("admin.categories.delete")}
            </button>
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => dialog.current?.open()}
              disabled={databaseError}
            >
              {t("admin.categories.add")} <Icon name="plus" size={18} />
            </button>
          </div>
        }
      />
      {databaseError ? (
        <p className="field-error" role="alert">{t("admin.database.unavailable")}</p>
      ) : databaseConfigured ? (
        <p className="database-banner" role="status">{t("admin.database.connected")}</p>
      ) : (
        <PreviewBanner />
      )}
      {mutationError && <p className="field-error" role="alert">{mutationError}</p>}

      <label className="category-search">
        <Icon name="search" size={18} />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("search.categoryPlaceholder")}
          aria-label={t("search.categoryPlaceholder")}
        />
      </label>

      <div className="tree-grid">
        {visibleTops.map((top) => {
          const subs = children(top.id);
          return (
            <section
              className={top.active ? "admin-card tree-card" : "admin-card tree-card off"}
              key={top.id}
            >
              <div className="tree-title">
                <span><Icon name="category" /></span>
                <div>
                  <h2>{top.name}</h2>
                  <small>
                    {t(top.active ? "admin.categories.visible" : "admin.categories.hidden")} ·{" "}
                    {childCount(childrenOf(top.id, cats).length)}
                  </small>
                  <ItemsBadge cat={top} />
                </div>
                <span className="tree-actions">
                  <EditButton cat={top} />
                  <Switch cat={top} />
                </span>
              </div>
              {subs.length > 0 && (
                <div className="tree-children">
                  {subs.map((sub) => {
                    const themes = children(sub.id);
                    const themeCount = childrenOf(sub.id, cats).length;
                    const open = themes.length > 0 && (searching || expanded.has(sub.id));
                    const listId = `tree-themes-${sub.id}`;
                    const addLabel = t("admin.categories.addChildOf").replace("{name}", sub.name);
                    return (
                      <div className={sub.active ? "tree-branch" : "tree-branch off"} key={sub.id}>
                        <div className={sub.active ? "tree-child" : "tree-child off"}>
                          <span className="tree-child-name">
                            <b>{sub.name}</b>
                            <ItemsBadge cat={sub} />
                          </span>
                          <span className="tree-actions">
                            {themeCount > 0 && (
                              <button
                                type="button"
                                className="tree-toggle"
                                aria-expanded={open}
                                aria-controls={open ? listId : undefined}
                                disabled={searching}
                                onClick={() =>
                                  setExpanded((current) => {
                                    const next = new Set(current);
                                    if (next.has(sub.id)) next.delete(sub.id);
                                    else next.add(sub.id);
                                    return next;
                                  })
                                }
                              >
                                {childCount(themeCount)}
                                <Icon name="chevron" size={14} />
                              </button>
                            )}
                            <button
                              type="button"
                              className="tree-icon-button"
                              aria-label={addLabel}
                              title={addLabel}
                              disabled={databaseError}
                              onClick={() => dialog.current?.open(sub.id)}
                            >
                              <Icon name="plus" size={16} />
                            </button>
                            <EditButton cat={sub} />
                            <Switch cat={sub} />
                          </span>
                        </div>
                        {open && (
                          <div className="tree-themes" id={listId}>
                            {themes.map((theme) => (
                              <div className={theme.active ? "tree-child is-theme" : "tree-child is-theme off"} key={theme.id}>
                                <span className="tree-child-name">
                                  <b>{theme.name}</b>
                                  <ItemsBadge cat={theme} />
                                </span>
                                <span className="tree-actions">
                                  <EditButton cat={theme} />
                                  <Switch cat={theme} />
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              <button
                type="button"
                className="tree-add"
                onClick={() => dialog.current?.open(top.id)}
                disabled={databaseError}
              >
                <Icon name="plus" size={16} /> {t("admin.categories.addSubcategory")}
              </button>
            </section>
          );
        })}
        {visibleTops.length === 0 && (
          <p className="category-search-empty">{t("admin.categories.noResults")}</p>
        )}
      </div>

      <CategoryDialog ref={dialog} cats={cats} onAdd={addCategory} onUpdate={updateCategory} />
      <dialog
        ref={deleteDialog}
        className="admin-dialog"
        aria-labelledby="delete-category-title"
        aria-describedby="delete-category-warning"
        onClick={(event) => {
          if (event.target === event.currentTarget && !deletingCategory) {
            event.currentTarget.close();
          }
        }}
        >
        <h2 id="delete-category-title">{t("admin.categories.deleteTitle")}</h2>
        <p id="delete-category-warning">{t("admin.categories.deleteWarning")}</p>
        <p className="category-delete-restrictions">{t("admin.categories.deleteRestrictions")}</p>
        <label>
          {t("admin.categories.selectDelete")}
          <select
            value={categoryToDelete}
            onChange={(event) => {
              setCategoryToDelete(event.target.value);
              setDeleteError("");
            }}
            disabled={deletingCategory}
          >
            <option value="">{t("admin.categories.selectDelete")}</option>
            {treeOrder(cats).map((category) => (
              <option key={category.id} value={category.id}>
                {categoryPath(category.id, cats).map((item) => item.name).join(" / ") || category.name}
              </option>
            ))}
          </select>
        </label>
        {deleteError && <p className="field-error" role="alert">{deleteError}</p>}
        <div className="dialog-actions">
          <button
            type="button"
            className="btn btn-line"
            onClick={() => deleteDialog.current?.close()}
            disabled={deletingCategory}
          >
            {t("admin.dialog.cancel")}
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => void deleteSelectedCategory()}
            disabled={deletingCategory}
          >
            {t(deletingCategory ? "admin.categories.deleting" : "admin.categories.confirmDelete")}
          </button>
        </div>
      </dialog>
    </>
  );
}
