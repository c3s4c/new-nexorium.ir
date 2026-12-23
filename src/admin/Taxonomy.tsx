import { useCallback, useEffect, useState } from 'react';
import { FolderKanban, Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import type { Category, CategoryKind, Tag } from '../shared/types';
import { api, ApiError, fallbackSlug, formatDateFa, slugify } from './api';
import { Button, ConfirmDialog, EmptyState, ErrorBox, Field, Modal, PageHeader, cx, toast } from './ui';

const KIND_LABELS: Record<CategoryKind, string> = {
  product: 'محصولات',
  project: 'پروژه‌ها',
  post: 'وبلاگ',
  page: 'برگه‌ها',
};

interface CategoryFormState {
  id: number | null;
  name: string;
  slug: string;
  kind: CategoryKind;
  description: string;
}
interface TagFormState {
  id: number | null;
  name: string;
  slug: string;
}
type DeleteTarget = { type: 'category'; item: Category } | { type: 'tag'; item: Tag };

export function TaxonomyPage() {
  const [tab, setTab] = useState<'categories' | 'tags'>('categories');
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [categoryForm, setCategoryForm] = useState<CategoryFormState | null>(null);
  const [tagForm, setTagForm] = useState<TagFormState | null>(null);
  const [modalError, setModalError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    Promise.all([api<Category[]>('/categories'), api<Tag[]>('/tags')])
      .then(([cats, tagList]) => {
        setCategories(cats);
        setTags(tagList);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'دریافت دسته‌بندی‌ها و برچسب‌ها ناموفق بود.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  function openCategoryCreate() {
    setModalError('');
    setFieldErrors({});
    setCategoryForm({ id: null, name: '', slug: '', kind: tab === 'tags' ? 'post' : 'post', description: '' });
  }
  function openCategoryEdit(item: Category) {
    setModalError('');
    setFieldErrors({});
    setCategoryForm({ id: item.id, name: item.name, slug: item.slug, kind: item.kind, description: item.description });
  }
  function openTagCreate() {
    setModalError('');
    setFieldErrors({});
    setTagForm({ id: null, name: '', slug: '' });
  }
  function openTagEdit(item: Tag) {
    setModalError('');
    setFieldErrors({});
    setTagForm({ id: item.id, name: item.name, slug: item.slug });
  }

  async function saveCategory() {
    if (!categoryForm) return;
    setSaving(true);
    setModalError('');
    setFieldErrors({});
    try {
      const body = { name: categoryForm.name, slug: categoryForm.slug, kind: categoryForm.kind, description: categoryForm.description };
      if (categoryForm.id === null) await api('/categories', { method: 'POST', body });
      else await api(`/categories/${categoryForm.id}`, { method: 'PUT', body });
      toast(categoryForm.id === null ? 'دسته‌بندی ایجاد شد.' : 'دسته‌بندی ویرایش شد.');
      setCategoryForm(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      if (err instanceof ApiError) {
        setModalError(err.message);
        setFieldErrors(err.fields ?? {});
      } else setModalError('ذخیره دسته‌بندی ناموفق بود.');
    } finally {
      setSaving(false);
    }
  }

  async function saveTag() {
    if (!tagForm) return;
    setSaving(true);
    setModalError('');
    setFieldErrors({});
    try {
      const body = { name: tagForm.name, slug: tagForm.slug };
      if (tagForm.id === null) await api('/tags', { method: 'POST', body });
      else await api(`/tags/${tagForm.id}`, { method: 'PUT', body });
      toast(tagForm.id === null ? 'برچسب ایجاد شد.' : 'برچسب ویرایش شد.');
      setTagForm(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      if (err instanceof ApiError) {
        setModalError(err.message);
        setFieldErrors(err.fields ?? {});
      } else setModalError('ذخیره برچسب ناموفق بود.');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      const path = deleteTarget.type === 'category' ? `/categories/${deleteTarget.item.id}` : `/tags/${deleteTarget.item.id}`;
      await api(path, { method: 'DELETE' });
      toast(deleteTarget.type === 'category' ? 'دسته‌بندی حذف شد.' : 'برچسب حذف شد.');
      setDeleteTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : 'حذف ناموفق بود.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="دسته‌بندی‌ها و برچسب‌ها"
        description="ساختار دسته‌بندی محصولات، پروژه‌ها و وبلاگ و همچنین برچسب‌های نوشته‌ها را مدیریت کنید. دسته‌بندی یا برچسبی که در محتوای منتشرشده استفاده شده باشد قابل حذف نیست."
        actions={
          tab === 'categories' ? (
            <Button variant="primary" icon={<Plus className="size-4" />} onClick={openCategoryCreate}>
              دسته‌بندی جدید
            </Button>
          ) : (
            <Button variant="primary" icon={<Plus className="size-4" />} onClick={openTagCreate}>
              برچسب جدید
            </Button>
          )
        }
      />

      <div className="mb-4 flex w-fit gap-1 rounded-xl border border-line bg-panel p-1">
        <button
          type="button"
          className={cx('a-btn a-btn-sm', tab === 'categories' ? 'border-accent/50 bg-accent/15 text-accent' : 'a-btn-subtle')}
          onClick={() => setTab('categories')}
        >
          <FolderKanban className="size-4" />
          دسته‌بندی‌ها ({categories.length.toLocaleString('fa-IR')})
        </button>
        <button
          type="button"
          className={cx('a-btn a-btn-sm', tab === 'tags' ? 'border-accent/50 bg-accent/15 text-accent' : 'a-btn-subtle')}
          onClick={() => setTab('tags')}
        >
          <Tags className="size-4" />
          برچسب‌ها ({tags.length.toLocaleString('fa-IR')})
        </button>
      </div>

      {error ? <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} /> : null}

      {!error && loading && categories.length === 0 && tags.length === 0 ? (
        <div className="a-card p-5 text-sm text-muted">در حال بارگذاری…</div>
      ) : null}

      {!error && tab === 'categories' ? (
        <div className="a-card overflow-hidden">
          {categories.length === 0 ? (
            <EmptyState icon={<FolderKanban className="size-6" />} title="دسته‌بندی‌ای وجود ندارد" action={<Button variant="primary" size="sm" icon={<Plus className="size-3.5" />} onClick={openCategoryCreate}>دسته‌بندی جدید</Button>} />
          ) : (
            <div className="overflow-x-auto">
              <table className="a-table">
                <thead>
                  <tr>
                    <th>نام</th>
                    <th>نامک</th>
                    <th>بخش</th>
                    <th>تعداد استفاده</th>
                    <th>آخرین ویرایش</th>
                    <th className="text-end">عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat.id}>
                      <td>
                        <p className="font-semibold text-ink">{cat.name}</p>
                        {cat.description ? <p className="mt-0.5 max-w-xs truncate text-[11px] text-muted2">{cat.description}</p> : null}
                      </td>
                      <td className="font-mono text-xs text-muted" dir="ltr">
                        {cat.slug}
                      </td>
                      <td>
                        <span className="a-badge">{KIND_LABELS[cat.kind]}</span>
                      </td>
                      <td className="text-xs text-muted">{(cat.usage_count ?? 0).toLocaleString('fa-IR')} مورد</td>
                      <td className="whitespace-nowrap text-xs text-muted2">{formatDateFa(cat.updated_at)}</td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" className="a-btn a-btn-subtle a-btn-icon" title="ویرایش" onClick={() => openCategoryEdit(cat)}>
                            <Pencil className="size-4" />
                          </button>
                          <button
                            type="button"
                            className="a-btn a-btn-subtle a-btn-icon text-bad hover:bg-bad/10 hover:text-bad"
                            title={(cat.usage_count ?? 0) > 0 ? 'این دسته‌بندی در حال استفاده است' : 'حذف'}
                            onClick={() => {
                              setDeleteError('');
                              setDeleteTarget({ type: 'category', item: cat });
                            }}
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {!error && tab === 'tags' ? (
        <div className="a-card overflow-hidden">
          {tags.length === 0 ? (
            <EmptyState icon={<Tags className="size-6" />} title="برچسبی وجود ندارد" action={<Button variant="primary" size="sm" icon={<Plus className="size-3.5" />} onClick={openTagCreate}>برچسب جدید</Button>} />
          ) : (
            <div className="overflow-x-auto">
              <table className="a-table">
                <thead>
                  <tr>
                    <th>نام برچسب</th>
                    <th>نامک</th>
                    <th>تعداد نوشته‌ها</th>
                    <th className="text-end">عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {tags.map((tag) => (
                    <tr key={tag.id}>
                      <td className="font-semibold text-ink">{tag.name}</td>
                      <td className="font-mono text-xs text-muted" dir="ltr">
                        {tag.slug}
                      </td>
                      <td className="text-xs text-muted">{(tag.usage_count ?? 0).toLocaleString('fa-IR')} نوشته</td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" className="a-btn a-btn-subtle a-btn-icon" title="ویرایش" onClick={() => openTagEdit(tag)}>
                            <Pencil className="size-4" />
                          </button>
                          <button
                            type="button"
                            className="a-btn a-btn-subtle a-btn-icon text-bad hover:bg-bad/10 hover:text-bad"
                            title="حذف"
                            onClick={() => {
                              setDeleteError('');
                              setDeleteTarget({ type: 'tag', item: tag });
                            }}
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {/* Category modal */}
      <Modal
        open={categoryForm !== null}
        title={categoryForm?.id === null ? 'دسته‌بندی جدید' : 'ویرایش دسته‌بندی'}
        onClose={() => !saving && setCategoryForm(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setCategoryForm(null)} disabled={saving}>
              انصراف
            </Button>
            <Button variant="primary" loading={saving} onClick={saveCategory}>
              ذخیره دسته‌بندی
            </Button>
          </>
        }
      >
        {categoryForm ? (
          <div className="grid gap-4">
            {modalError ? <p className="rounded-xl border border-bad/35 bg-bad/[0.08] px-3.5 py-2.5 text-sm leading-7 text-[#fecdd3]">{modalError}</p> : null}
            <Field label="نام دسته‌بندی" htmlFor="cat-name" error={fieldErrors.name} required>
              <input
                id="cat-name"
                className="a-input"
                value={categoryForm.name}
                maxLength={100}
                onChange={(event) => {
                  const name = event.target.value;
                  setCategoryForm((prev) => (prev ? { ...prev, name, slug: prev.id === null && !prev.slug ? slugify(name) : prev.slug } : prev));
                }}
              />
            </Field>
            <Field label="نامک (Slug)" htmlFor="cat-slug" error={fieldErrors.slug} required>
              <div className="flex gap-2">
                <input id="cat-slug" className="a-input min-w-0 flex-1 text-left" dir="ltr" value={categoryForm.slug} maxLength={80} onChange={(event) => setCategoryForm((prev) => (prev ? { ...prev, slug: event.target.value.toLowerCase().replace(/\s+/g, '-') } : prev))} />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCategoryForm((prev) => (prev ? { ...prev, slug: slugify(prev.name) || fallbackSlug(prev.kind) } : prev))}
                >
                  تولید خودکار
                </Button>
              </div>
            </Field>
            <Field label="بخش" htmlFor="cat-kind" error={fieldErrors.kind} required hint="دسته‌بندی‌ها فقط در همان بخش (محصولات، پروژه‌ها یا وبلاگ) قابل انتخاب هستند.">
              <select id="cat-kind" className="a-input" value={categoryForm.kind} onChange={(event) => setCategoryForm((prev) => (prev ? { ...prev, kind: event.target.value as CategoryKind } : prev))}>
                <option value="product">محصولات</option>
                <option value="project">پروژه‌ها</option>
                <option value="post">وبلاگ</option>
                <option value="page">برگه‌ها</option>
              </select>
            </Field>
            <Field label="توضیحات (اختیاری)" htmlFor="cat-desc" error={fieldErrors.description} hint="در توضیحات متا و بالای صفحه دسته‌بندی وبلاگ استفاده می‌شود.">
              <textarea id="cat-desc" className="a-input" rows={2} value={categoryForm.description} maxLength={300} onChange={(event) => setCategoryForm((prev) => (prev ? { ...prev, description: event.target.value } : prev))} />
            </Field>
          </div>
        ) : null}
      </Modal>

      {/* Tag modal */}
      <Modal
        open={tagForm !== null}
        title={tagForm?.id === null ? 'برچسب جدید' : 'ویرایش برچسب'}
        onClose={() => !saving && setTagForm(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setTagForm(null)} disabled={saving}>
              انصراف
            </Button>
            <Button variant="primary" loading={saving} onClick={saveTag}>
              ذخیره برچسب
            </Button>
          </>
        }
      >
        {tagForm ? (
          <div className="grid gap-4">
            {modalError ? <p className="rounded-xl border border-bad/35 bg-bad/[0.08] px-3.5 py-2.5 text-sm leading-7 text-[#fecdd3]">{modalError}</p> : null}
            <Field label="نام برچسب" htmlFor="tag-name" error={fieldErrors.name} required>
              <input
                id="tag-name"
                className="a-input"
                value={tagForm.name}
                maxLength={60}
                onChange={(event) => {
                  const name = event.target.value;
                  setTagForm((prev) => (prev ? { ...prev, name, slug: prev.id === null && !prev.slug ? slugify(name) : prev.slug } : prev));
                }}
              />
            </Field>
            <Field label="نامک (Slug)" htmlFor="tag-slug" error={fieldErrors.slug} required hint="در نشانی /blog/tag/نامک استفاده می‌شود.">
              <div className="flex gap-2">
                <input id="tag-slug" className="a-input min-w-0 flex-1 text-left" dir="ltr" value={tagForm.slug} maxLength={80} onChange={(event) => setTagForm((prev) => (prev ? { ...prev, slug: event.target.value.toLowerCase().replace(/\s+/g, '-') } : prev))} />
                <Button variant="ghost" size="sm" onClick={() => setTagForm((prev) => (prev ? { ...prev, slug: slugify(prev.name) || fallbackSlug('tag') } : prev))}>
                  تولید خودکار
                </Button>
              </div>
            </Field>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title={deleteTarget?.type === 'category' ? 'حذف دسته‌بندی' : 'حذف برچسب'}
        message={
          deleteTarget ? (
            <>
              آیا از حذف «<strong className="text-ink">{deleteTarget.item.name}</strong>» اطمینان دارید؟
              {deleteTarget.type === 'category' && (deleteTarget.item.usage_count ?? 0) > 0 ? (
                <span className="mt-2 block text-xs text-warn">این دسته‌بندی در {(deleteTarget.item.usage_count ?? 0).toLocaleString('fa-IR')} محتوا استفاده شده است؛ تا زمانی که محتوای مرتبط به دسته‌بندی دیگری منتقل نشود، حذف ممکن نیست.</span>
              ) : null}
              {deleteError ? <span className="mt-2 block rounded-lg border border-bad/35 bg-bad/[0.08] px-3 py-2 text-xs leading-6 text-[#fecdd3]">{deleteError}</span> : null}
            </>
          ) : null
        }
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (deleting) return;
          setDeleteTarget(null);
          setDeleteError('');
        }}
      />
    </div>
  );
}
