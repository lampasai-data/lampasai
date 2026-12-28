import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useLanguage } from "../../../i18n";
import { supabase } from "../../../lib/supabase";
import { adminLocale } from "../../../i18n/admin";
import { EMAIL_T, TEMPLATE_CATEGORIES } from "../../../i18n/adminEmails";
import { IconPencil, IconTrash } from "../../../components/admin/AdminIcons";
import Tooltip from "../../../components/Tooltip";
import Badge from "../../../components/admin/Badge";
import DataTable, { type Column } from "../../../components/admin/DataTable";
import FilterSelect from "../../../components/admin/FilterSelect";
import { clearDraft, loadDraft, saveDraft } from "./draft";
import { EmailPreviewPane } from "./EmailPreview";
import MessageEditor from "./MessageEditor";
import { btnDanger, btnGhost, btnPrimary, btnTrash } from "./SentTab";
import { toParagraphs, type EmailsApi, type EmailTemplate } from "./types";

const fieldClass = "w-full rounded-lg border border-black/12 bg-white px-3 py-2 text-sm text-ink";
const labelClass = "mb-1.5 block text-xs font-bold text-muted";

interface Form {
  id: string | null;
  category: string;
  name: string;
  subject: string;
  body: string;
  subjectEn: string;
  bodyEn: string;
  cta: string;
  ctaEn: string;
  ctaUrl: string;
}

const formOf = (m: EmailTemplate): Form => ({
  id: m.id,
  category: m.category,
  name: m.name,
  subject: m.subject,
  body: m.body,
  subjectEn: m.subject_en ?? "",
  bodyEn: m.body_en ?? "",
  cta: m.cta_label ?? "",
  ctaEn: m.cta_label_en ?? "",
  ctaUrl: m.cta_url ?? "",
});
const BLANK: Form = { id: null, category: "other", name: "", subject: "", body: "", subjectEn: "", bodyEn: "", cta: "", ctaEn: "", ctaUrl: "" };
const NEW = "nouveau";

// Unsaved changes, one draft per template. `base` is the saved version they
// started from: once the template has changed elsewhere, the draft is dropped.
interface Draft {
  form: Form;
  base: string;
}
const draftKey = (id: string | null) => `template:${id ?? NEW}`;
const same = (a: Form, b: Form) => JSON.stringify(a) === JSON.stringify(b);

export default function TemplatesTab({ api }: { api: EmailsApi }) {
  const { lang } = useLanguage();
  const t = EMAIL_T[lang];
  const locale = adminLocale(lang);
  // The open template is named in the URL (?modele=), so reloading the page keeps it open.
  const [params, setParams] = useSearchParams();
  const savedForm = (id: string | null) => {
    const m = api.templates.find((x) => x.id === id);
    return m ? formOf(m) : BLANK;
  };
  const baseOf = (id: string | null) => api.templates.find((x) => x.id === id)?.updated_at ?? "";
  // The saved text of a template, or its unsaved changes when there are some.
  const start = (id: string | null) => {
    const draft = loadDraft<Draft>(draftKey(id));
    const kept = draft && draft.base === baseOf(id) && !same(draft.form, savedForm(id));
    return { form: kept ? { ...BLANK, ...draft.form } : savedForm(id), restored: Boolean(kept) };
  };
  const [first] = useState(() => {
    const id = params.get("modele");
    return id === NEW ? start(null) : api.templates.some((m) => m.id === id) ? start(id) : null;
  });
  const [form, setForm] = useState<Form | null>(first?.form ?? null);
  const [restored, setRestored] = useState(first?.restored ?? false);
  function open(id: string | null) {
    const next = start(id);
    setForm(next.form);
    setRestored(next.restored);
    setTab("fr");
    setParams({ tab: "templates", modele: id ?? NEW }, { replace: true });
  }
  function close() {
    if (form) clearDraft(draftKey(form.id));
    setForm(null);
    setParams({ tab: "templates" }, { replace: true });
  }
  useEffect(() => {
    if (!form) return;
    if (same(form, savedForm(form.id))) clearDraft(draftKey(form.id));
    else saveDraft(draftKey(form.id), { form, base: baseOf(form.id) } satisfies Draft);
    // Only what is typed writes the draft, not a reload of the list.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [form]);
  const [tab, setTab] = useState<"fr" | "en">("fr");
  const sampleName = tab === "fr" ? "Prénom" : "First name";
  const [busy, setBusy] = useState(false);
  const [selecting, setSelecting] = useState<Set<string> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const categoryLabel = (c: string) => t.categories[c as keyof typeof t.categories] ?? c;

  async function save() {
    if (!supabase || !form) return;
    setBusy(true);
    setError(null);
    const hasEn = form.subjectEn.trim() !== "" && form.bodyEn.trim() !== "";
    const row = {
      category: form.category,
      name: form.name.trim(),
      subject: form.subject.trim(),
      body: form.body,
      subject_en: hasEn ? form.subjectEn.trim() : null,
      body_en: hasEn ? form.bodyEn : null,
      cta_label: form.cta.trim() || null,
      cta_label_en: form.ctaEn.trim() || null,
      cta_url: form.ctaUrl.trim() || null,
    };
    const { error: e } = form.id
      ? await supabase.from("admin_email_templates").update({ ...row, updated_at: new Date().toISOString() }).eq("id", form.id)
      : await supabase.from("admin_email_templates").insert(row);
    setBusy(false);
    if (e) {
      setError(e.message);
      return;
    }
    close();
    await api.reload();
  }

  async function trash(ids: string[]) {
    if (!supabase || ids.length === 0) return;
    const { error: e } = await supabase
      .from("admin_email_templates")
      .update({ trashed_at: new Date().toISOString() })
      .in("id", ids);
    if (e) setError(e.message);
    setSelecting(null);
    await api.reload();
  }

  const columns: Column<EmailTemplate>[] = [
    {
      key: "category",
      label: t.templates.category,
      value: (m) => categoryLabel(m.category),
      filter: "options",
      render: (m) => <Badge tone="teal">{categoryLabel(m.category)}</Badge>,
    },
    { key: "name", label: t.templates.name, value: (m) => m.name, render: (m) => <span className="font-medium text-ink">{m.name}</span> },
    { key: "subject", label: t.templates.subject, value: (m) => m.subject },
    {
      key: "langs",
      label: t.composer.language,
      value: (m) => (m.body_en ? "FR + EN" : "FR"),
      filter: "options",
    },
    {
      key: "updated",
      label: t.templates.colUpdated,
      value: (m) => m.updated_at,
      filter: "date",
      render: (m) => new Date(m.updated_at).toLocaleString(locale),
    },
  ];

  return (
    <div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted">{t.templates.intro}</p>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={btnPrimary} onClick={() => open(null)}>
            <IconPencil /> {t.newTemplate}
          </button>
          {selecting ? (
            <>
              <button type="button" className={btnGhost} onClick={() => setSelecting(null)}>
                {t.cancel}
              </button>
              <button type="button" className={btnDanger} disabled={selecting.size === 0} onClick={() => trash([...selecting])}>
                <IconTrash /> {t.moveToTrash(selecting.size)}
              </button>
            </>
          ) : (
            <Tooltip label={t.deleteMode} align="end">
              <button type="button" className={btnTrash} aria-label={t.deleteMode} onClick={() => setSelecting(new Set())}>
                <IconTrash />
              </button>
            </Tooltip>
          )}
        </div>
      </div>
      {error && <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-danger-ink">{error}</p>}

      {form && (
        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
          <div className="space-y-4 rounded-2xl border border-black/8 bg-white p-5 shadow-sm">
            <h3 className="font-display text-base font-semibold text-ink">{form.id ? t.templates.edit : t.templates.newTitle}</h3>
            {restored && (
              <p className="-mt-2 text-xs text-muted">
                {t.templates.draftBack}{" "}
                <button
                  type="button"
                  className="font-semibold text-teal-dark hover:underline"
                  onClick={() => {
                    setForm(savedForm(form.id));
                    setRestored(false);
                  }}
                >
                  {form.id ? t.templates.savedVersion : t.composer.startOver}
                </button>
              </p>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelClass}>{t.templates.category}</label>
                <FilterSelect
                  label={t.templates.category}
                  value={form.category}
                  onChange={(category) => setForm({ ...form, category })}
                  listClassName="max-w-full"
                  options={TEMPLATE_CATEGORIES.map((c) => ({ value: c, label: t.categories[c] }))}
                />
              </div>
              <div>
                <label className={labelClass}>{t.templates.name}</label>
                <input value={form.name} placeholder={t.templates.namePlaceholder} onChange={(e) => setForm({ ...form, name: e.target.value })} className={fieldClass} />
              </div>
            </div>
            <div className="flex w-fit gap-0.5 rounded-xl border border-black/8 p-1">
              {(["fr", "en"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setTab(l)}
                  className={`rounded-lg px-4 py-1.5 text-[13px] font-bold transition ${
                    tab === l ? "bg-teal/13 text-teal-dark" : "text-muted hover:text-ink"
                  }`}
                >
                  {l === "fr" ? t.composer.tabFrench : t.composer.tabEnglish}
                  {l === "en" && form.subjectEn.trim() && form.bodyEn.trim() ? " ✓" : ""}
                </button>
              ))}
            </div>
            {tab === "en" && <p className="-mt-2 text-xs text-muted">{t.templates.englishVersion}. {t.composer.englishHint}</p>}
            <div>
              <label className={labelClass}>{t.templates.subject}</label>
              <input
                value={tab === "fr" ? form.subject : form.subjectEn}
                maxLength={150}
                onChange={(e) => setForm({ ...form, ...(tab === "fr" ? { subject: e.target.value } : { subjectEn: e.target.value }) })}
                className={fieldClass}
              />
            </div>
            <div>
              <label className={labelClass}>{t.templates.body}</label>
              <MessageEditor
                key={tab}
                value={tab === "fr" ? form.body : form.bodyEn}
                textLang={tab}
                placeholder={t.templates.bodyPlaceholder}
                onChange={(text) => setForm({ ...form, ...(tab === "fr" ? { body: text } : { bodyEn: text }) })}
              />
              <p className="mt-1 text-xs text-muted">{t.format.hint} {t.composer.messageHint}</p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelClass}>{t.composer.ctaLabel}</label>
                <input
                  value={tab === "fr" ? form.cta : form.ctaEn}
                  placeholder={t.composer.ctaOptional}
                  onChange={(e) => setForm({ ...form, ...(tab === "fr" ? { cta: e.target.value } : { ctaEn: e.target.value }) })}
                  className={fieldClass}
                />
              </div>
              <div>
                <label className={labelClass}>{t.composer.ctaUrl}</label>
                <input value={form.ctaUrl} placeholder="https://lampasai.com/academy" onChange={(e) => setForm({ ...form, ctaUrl: e.target.value })} className={fieldClass} />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" className={btnGhost} disabled={busy} onClick={close}>
                {t.cancel}
              </button>
              <button type="button" className={btnPrimary} disabled={busy || !form.name.trim() || !form.subject.trim() || !form.body.trim() || (form.ctaUrl.trim() !== "" && !form.ctaUrl.trim().startsWith("https://"))} onClick={save}>
                {busy ? t.saving : t.save}
              </button>
            </div>
          </div>
          <EmailPreviewPane
            title={t.composer.previewTitle}
            firstName={sampleName}
            paragraphs={toParagraphs((tab === "fr" ? form.body : form.bodyEn).split("{prenom}").join(sampleName))}
            ctaLabel={(tab === "fr" ? form.cta : form.ctaEn || form.cta).trim() || undefined}
            emailLang={tab}
          />
        </div>
      )}

      <DataTable
        rows={api.templates}
        columns={columns}
        rowKey={(m) => m.id}
        emptyText={t.templates.empty}
        initialSort={{ key: "updated", dir: "desc" }}
        selected={selecting ?? undefined}
        onSelectedChange={selecting ? setSelecting : undefined}
        onRowClick={
          selecting
            ? undefined
            : (m) => open(m.id)
        }
      />
    </div>
  );
}
