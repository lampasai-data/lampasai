import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../../context/AuthContext";
import { useLanguage } from "../../../i18n";
import { loadList, loadListIds, personLabel, usePeople, type Person } from "../../../lib/adminData";
import { supabase } from "../../../lib/supabase";
import { ADMIN_T, adminLocale } from "../../adminI18n";
import { EMAIL_T, SEGMENT_IDS, type SegmentId } from "../../adminEmailsI18n";
import Tooltip from "../../../components/Tooltip";
import FilterSelect from "../FilterSelect";
import { clearDraft, loadDraft, saveDraft } from "./draft";
import { EmailPreviewPane } from "./EmailPreview";
import MessageEditor from "./MessageEditor";
import { toParagraphs, type EmailCampaign, type EmailTemplate } from "./types";

const fieldClass = "w-full rounded-lg border border-black/12 bg-white px-3 py-2 text-sm text-ink";
/** Recipients listed on screen; everyone gets the e-mail, shown or not. */
const MEMBERS_SHOWN = 200;
const labelClass = "mb-1.5 block text-xs font-bold text-muted";

type Lang = "fr" | "en";
interface Counts {
  recipients: number;
  fr: number;
  en: number;
  unsubscribed_excluded: number;
}

interface Text {
  subject: string;
  message: string;
  cta: string;
}
export const COMPOSER_DRAFT = "composer";
export interface ComposerDraft {
  /** Closed on purpose, or still on screen when the page went away. */
  open: boolean;
  /** Visit it was started from, see `initialKey`. */
  from: string;
  type: "service" | "promotion";
  segment: SegmentId;
  ids: string[];
  language: "" | Lang;
  content: { fr: Text; en: Text };
  templateId: string;
  ctaUrl: string;
  /** Sending time, as typed (local time), or empty for now. */
  when: string;
}
const EMPTY = { fr: { subject: "", message: "", cta: "" }, en: { subject: "", message: "", cta: "" } };

/** A date in the format of <input type="datetime-local">, in local time. */
const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

const fromCampaign = (c: EmailCampaign, from: string): ComposerDraft => ({
  open: true,
  from,
  type: c.type,
  segment: c.segment as SegmentId,
  ids: c.recipient_ids ?? [],
  language: (c.language_filter as Lang | null) ?? "",
  content: {
    fr: { subject: c.subject, message: c.message, cta: c.cta_label ?? "" },
    en: { subject: c.subject_en ?? "", message: c.message_en ?? "", cta: c.cta_label_en ?? "" },
  },
  templateId: "",
  ctaUrl: c.cta_url ?? "",
  when: c.scheduled_at ? localInput(new Date(c.scheduled_at)) : "",
});

export default function Composer({
  templates,
  initial,
  initialKey,
  edited,
  onClose,
  onSent,
}: {
  templates: EmailTemplate[];
  // Pre-filled targeting, e.g. people picked in the Users table.
  initial?: { segment?: SegmentId; ids?: string[] };
  // Identifies the visit that brought `initial`: reloading the same visit keeps
  // the draft's own targeting, a new one applies `initial`.
  initialKey: string;
  // A scheduled e-mail to change, instead of the draft.
  edited?: EmailCampaign | null;
  onClose: () => void;
  onSent: () => void;
}) {
  const { lang } = useLanguage();
  const t = EMAIL_T[lang];
  const c = t.composer;
  const { profile } = useAuth();

  const [draft] = useState(() => (edited ? fromCampaign(edited, initialKey) : loadDraft<ComposerDraft>(COMPOSER_DRAFT)));
  const [restored, setRestored] = useState(Boolean(draft) && !edited);
  const target = initial && draft?.from !== initialKey ? initial : null;
  const [type, setType] = useState<"service" | "promotion">(draft?.type ?? "service");
  const [segment, setSegment] = useState<SegmentId>(
    target ? (target.ids?.length ? "selection" : (target.segment ?? "dormant")) : (draft?.segment ?? "dormant")
  );
  const [ids, setIds] = useState<string[]>(target ? (target.ids ?? []) : (draft?.ids ?? []));
  const [language, setLanguage] = useState<"" | Lang>(draft?.language ?? "");
  const [showMembers, setShowMembers] = useState(false);
  const [members, setMembers] = useState<Person[] | null>(null);
  const [search, setSearch] = useState("");
  // Content, one version per language (French is required, English optional).
  const [tab, setTab] = useState<Lang>("fr");
  // Confirmation d'un envoi reel dans une fenetre de l'admin, pas la boite native du navigateur (window.confirm).
  const [confirmation, setConfirmation] = useState(false);
  const [content, setContent] = useState(draft?.content ?? EMPTY);
  const [templateId, setTemplateId] = useState(draft?.templateId ?? "");
  const [ctaUrl, setCtaUrl] = useState(draft?.ctaUrl ?? "");
  // Empty: leaves as soon as it is confirmed.
  const [when, setWhen] = useState(draft?.when ?? "");
  const whenPast = when !== "" && !(new Date(when).getTime() > Date.now());
  const whenLabel = when && new Date(when).toLocaleString(adminLocale(lang), { dateStyle: "long", timeStyle: "short" });
  const [count, setCount] = useState<Counts | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const cur = content[tab];
  const setCur = (patch: Partial<typeof cur>) => setContent((prev) => ({ ...prev, [tab]: { ...prev[tab], ...patch } }));
  const hasEnglish = content.en.subject.trim() !== "" && content.en.message.trim() !== "";

  // Everything typed is kept as a draft until the e-mail is sent.
  const hasText = [content.fr, content.en].some((x) => x.subject.trim() || x.message.trim());
  const done = useRef(false);
  const keepDraft = (open: boolean) => {
    if (done.current) return;
    if (!hasText) return clearDraft(COMPOSER_DRAFT);
    saveDraft(COMPOSER_DRAFT, { open, from: initialKey, type, segment, ids, language, content, templateId, ctaUrl, when } satisfies ComposerDraft);
  };
  useEffect(() => {
    keepDraft(true);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [type, segment, ids, language, content, templateId, ctaUrl, when]);
  function close() {
    keepDraft(false);
    onClose();
  }

  // Live "n recipients" for the current targeting, with the French / English
  // split (counts only, never addresses).
  useEffect(() => {
    if (!supabase) return;
    setCount(null);
    const timer = setTimeout(() => {
      supabase!
        .rpc("admin_count_email_recipients", { p_segment: segment, p_ids: ids, p_type: type, p_language: language || null })
        .then(({ data: res, error }) => {
          if (!error && res) setCount(res as Counts);
        });
    }, 250);
    return () => clearTimeout(timer);
  }, [segment, ids, type, language]);

  // Who the current group contains, so the list can be checked and picked from.
  useEffect(() => {
    if (!supabase || !showMembers || segment === "selection") return;
    setMembers(null);
    let current = true;
    loadList<Person>("recipients", { segment, type, language: language || null }, { sort: "first_name", limit: MEMBERS_SHOWN })
      .then(({ rows }) => current && setMembers(rows))
      .catch(() => current && setMembers([]));
    return () => {
      current = false;
    };
  }, [showMembers, segment, type, language]);

  // Looked up by the database, on the name or the e-mail.
  const [found, setFound] = useState<Person[]>([]);
  useEffect(() => {
    if (!supabase || !search.trim()) return setFound([]);
    let current = true;
    const timer = setTimeout(() => {
      loadList<Person>("people", {}, { search, search_in: ["first_name", "email"], sort: "first_name", limit: 8 + ids.length })
        .then(({ rows }) => current && setFound(rows))
        .catch(() => current && setFound([]));
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [search, ids]);
  const matches = found.filter((p) => !ids.includes(p.id)).slice(0, 8);
  const people = usePeople(ids);
  const nameOf = (id: string) => personLabel(people.get(id), id);

  const ready =
    content.fr.subject.trim() !== "" &&
    content.fr.message.trim() !== "" &&
    (ctaUrl === "" || ctaUrl.startsWith("https://")) &&
    (segment !== "selection" || ids.length > 0);

  async function send(test: boolean, testLanguage?: Lang, confirme = false) {
    if (!supabase || !ready || (!test && whenPast)) return;
    if (!test && !confirme) { setConfirmation(true); return; }
    setConfirmation(false);
    setBusy(true);
    setFeedback(null);
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    const { data: res, error } = await supabase.functions.invoke("admin-send-email", {
      body: {
        ...(!test && when ? { scheduled: { type, at: new Date(when).toISOString() } } : { type }),
        segment,
        ids,
        language: language || null,
        subject: content.fr.subject,
        message: content.fr.message,
        cta_label: content.fr.cta.trim() || undefined,
        subject_en: hasEnglish ? content.en.subject : undefined,
        message_en: hasEnglish ? content.en.message : undefined,
        cta_label_en: hasEnglish ? content.en.cta.trim() || undefined : undefined,
        cta_url: ctaUrl.trim() || undefined,
        test,
        test_language: testLanguage,
      },
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    setBusy(false);
    if (error || res?.error) {
      let text = res?.error ?? error?.message ?? "Error";
      try {
        const body = await (error as { context?: Response } | null)?.context?.json();
        if (body?.error) text = body.error;
      } catch {
        // response was not JSON
      }
      setFeedback({ ok: false, text });
      return;
    }
    if (!test) {
      done.current = true;
      clearDraft(COMPOSER_DRAFT);
    }
    if (!test && when) {
      setFeedback({ ok: true, text: c.scheduled(whenLabel) });
      onSent();
      setTimeout(onClose, 1500);
      return;
    }
    setFeedback({
      ok: res.failed === 0,
      text: test ? c.testSent : `${c.sentResult(res.sent, res.recipients, res.failed)}${res.english ? ` (${c.sentEnglish(res.english)})` : ""}`,
    });
    if (!test) {
      onSent();
      if (res.failed === 0) setTimeout(onClose, 1500);
    }
  }

  async function saveAsTemplate() {
    if (!supabase || !content.fr.subject.trim() || !content.fr.message.trim()) return;
    const name = window.prompt(t.templates.name, content.fr.subject.trim());
    if (!name?.trim()) return;
    const { error } = await supabase.from("admin_email_templates").insert({
      category: type === "promotion" ? "promotion" : "other",
      name: name.trim(),
      subject: content.fr.subject,
      body: content.fr.message,
      subject_en: hasEnglish ? content.en.subject : null,
      body_en: hasEnglish ? content.en.message : null,
      cta_label: content.fr.cta.trim() || null,
      cta_label_en: content.en.cta.trim() || null,
      cta_url: ctaUrl.trim() || null,
    });
    setFeedback(error ? { ok: false, text: error.message } : { ok: true, text: t.templates.newTitle + " ✓" });
    if (!error) onSent();
  }

  const typeButton = (value: "service" | "promotion", label: string, hint: string) => (
    <button
      type="button"
      onClick={() => setType(value)}
      aria-pressed={type === value}
      className={`flex-1 rounded-xl border px-3 py-2.5 text-left transition ${
        type === value ? "border-teal bg-teal/10" : "border-black/12 hover:border-black/25"
      }`}
    >
      <span className="block text-sm font-bold text-ink">{label}</span>
      <span className="block text-xs text-muted">{hint}</span>
    </button>
  );

  const sampleName = profile?.first_name ?? (tab === "fr" ? "Prénom" : "First name");
  const preview = toParagraphs(cur.message.split("{prenom}").join(sampleName));
  const englishRecipients = count?.en ?? 0;

  return (
    <>
    <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
      <div className="space-y-4 rounded-2xl border border-black/8 bg-white p-5 shadow-sm">
        <h3 className="font-display text-base font-semibold text-ink">{c.title}</h3>
        {restored && (
          <p className="-mt-2 text-xs text-muted">
            {c.draftBack}{" "}
            <button
              type="button"
              className="font-semibold text-teal-dark hover:underline"
              onClick={() => {
                setContent(EMPTY);
                setCtaUrl("");
                setTemplateId("");
                setWhen("");
                setRestored(false);
              }}
            >
              {c.startOver}
            </button>
          </p>
        )}

        <div>
          <span className={labelClass}>{c.type}</span>
          <div className="flex flex-col gap-2 sm:flex-row">
            {typeButton("service", c.typeService, c.typeServiceHint)}
            {typeButton("promotion", c.typePromotion, c.typePromotionHint)}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">
          <div>
            <label className={labelClass}>{c.target}</label>
            <FilterSelect
              label={c.target}
              value={segment}
              onChange={(id) => setSegment(id as SegmentId)}
              options={SEGMENT_IDS.map((id) => ({ value: id, label: t.segments[id].label }))}
            />
          </div>
          <div>
            <label className={labelClass}>{c.language}</label>
            <FilterSelect
              label={c.language}
              value={language}
              onChange={(l) => setLanguage(l as "" | Lang)}
              listClassName="max-w-full"
              options={[{ value: "", label: c.langAll }, { value: "fr", label: c.langFr }, { value: "en", label: c.langEn }]}
            />
          </div>
        </div>
        <p className="-mt-2 text-xs text-muted">
          {t.segments[segment].hint}
          {" · "}
          <b className="text-ink">{count ? c.recipients(count.recipients) : "…"}</b>
          {count && count.recipients > 0 && ` (${c.split(count.fr, count.en)})`}
          {count && count.unsubscribed_excluded > 0 && ` · ${c.unsubscribedExcluded(count.unsubscribed_excluded)}`}
        </p>

        {segment !== "selection" && count && count.recipients > 0 && (
          <div>
            <button type="button" onClick={() => setShowMembers((v) => !v)} className="text-sm font-semibold text-teal-dark hover:underline">
              {showMembers ? c.hideRecipients : c.showRecipients(count.recipients)}
            </button>
            {showMembers && (
              <div className="mt-2 rounded-lg border border-black/10">
                <ul className="max-h-56 overflow-y-auto">
                  {members === null && <li className="px-3 py-2 text-sm text-muted">{t.loading}</li>}
                  {members?.length === 0 && <li className="px-3 py-2 text-sm text-muted">{c.noRecipients}</li>}
                  {members?.map((p) => (
                    <li key={p.id} className="flex items-baseline justify-between gap-3 border-b border-black/5 px-3 py-1.5 text-sm last:border-0">
                      <span className="font-medium text-ink">
                        {p.first_name ?? "-"}
                        <span className="ml-2 text-[11px] font-normal text-muted uppercase">{p.language ?? "fr"}</span>
                      </span>
                      <span className="truncate text-xs text-muted">{p.email}</span>
                    </li>
                  ))}
                  {members && count.recipients > members.length && (
                    <li className="px-3 py-2 text-xs text-muted">+ {count.recipients - members.length}</li>
                  )}
                </ul>
                {members && members.length > 0 && (
                  <div className="border-t border-black/8 px-3 py-2">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          setIds(await loadListIds("recipients", { segment, type, language: language || null }));
                          setSegment("selection");
                        } catch {
                          setFeedback({ ok: false, text: ADMIN_T[lang].dt.loadError });
                        }
                      }}
                      className="text-sm font-semibold text-teal-dark hover:underline"
                    >
                      {c.pickByHand}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {segment === "selection" && (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-bold text-muted">{c.pickMembers}</label>
              {ids.length > 0 && (
                <button type="button" onClick={() => setIds([])} className="text-xs font-semibold text-teal-dark hover:underline">
                  {c.clearAll}
                </button>
              )}
            </div>
            <div className="mb-2 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
              {ids.map((id) => (
                <span key={id} className="inline-flex items-center gap-1.5 rounded-full bg-teal/12 py-1 pr-1.5 pl-3 text-xs text-teal-dark">
                  {nameOf(id)}
                  <button
                    type="button"
                    onClick={() => setIds(ids.filter((x) => x !== id))}
                    className="flex h-5 w-5 items-center justify-center rounded-full bg-black/8 hover:bg-black/15"
                    aria-label={lang === "fr" ? "Retirer" : "Remove"}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={c.searchMember} className={fieldClass} />
            {matches.length > 0 && (
              <ul className="mt-1 max-h-48 overflow-y-auto rounded-lg border border-black/10 bg-white">
                {matches.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setIds([...ids, p.id]);
                        setSearch("");
                      }}
                      className="block w-full px-3 py-2 text-left text-sm text-ink hover:bg-black/[0.04]"
                    >
                      {p.first_name ?? "-"} <span className="text-muted">{p.email}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div>
          <label className={labelClass}>{c.template}</label>
          <FilterSelect
            label={c.template}
            value={templateId}
            onChange={(id) => {
              setTemplateId(id);
              const tpl = templates.find((x) => x.id === id);
              if (tpl) {
                setContent({
                  fr: { subject: tpl.subject, message: tpl.body, cta: tpl.cta_label ?? "" },
                  en: { subject: tpl.subject_en ?? "", message: tpl.body_en ?? "", cta: tpl.cta_label_en ?? "" },
                });
                setCtaUrl(tpl.cta_url ?? "");
              }
            }}
            listClassName="max-w-full"
            options={[{ value: "", label: c.noTemplate }, ...templates.map((tpl) => ({ value: tpl.id, label: tpl.name + (tpl.body_en ? " · FR/EN" : "") }))]}
          />
        </div>

        <div className="flex gap-0.5 rounded-xl border border-black/8 p-1 w-fit">
          {(["fr", "en"] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setTab(l)}
              className={`rounded-lg px-4 py-1.5 text-[13px] font-bold transition ${
                tab === l ? "bg-teal/13 text-teal-dark" : "text-muted hover:text-ink"
              }`}
            >
              {l === "fr" ? c.tabFrench : c.tabEnglish}
              {l === "en" && hasEnglish && " ✓"}
            </button>
          ))}
        </div>
        {tab === "en" && <p className="-mt-2 text-xs text-muted">{c.englishHint}</p>}

        <div>
          <label className={labelClass}>{c.subject}</label>
          <input value={cur.subject} maxLength={150} onChange={(e) => setCur({ subject: e.target.value })} className={fieldClass} />
        </div>
        <div>
          <label className={labelClass}>{c.message}</label>
          <MessageEditor key={tab} value={cur.message} textLang={tab} onChange={(message) => setCur({ message })} />
          <p className="mt-1 text-xs text-muted">{t.format.hint} {c.messageHint}</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>{c.ctaLabel}</label>
            <input value={cur.cta} onChange={(e) => setCur({ cta: e.target.value })} placeholder={c.ctaOptional} className={fieldClass} />
          </div>
          <div>
            <label className={labelClass}>{c.ctaUrl}</label>
            <input value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} placeholder="https://lampasai.com/academy" className={fieldClass} />
          </div>
        </div>

        <div>
          <span className={labelClass}>{c.when}</span>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-0.5 rounded-xl border border-black/8 p-1">
              {([false, true] as const).map((later) => (
                <button
                  key={String(later)}
                  type="button"
                  aria-pressed={(when !== "") === later}
                  onClick={() => {
                    if (!later) setWhen("");
                    else if (!when) {
                      // Tomorrow at 9, the most likely choice.
                      const d = new Date();
                      d.setDate(d.getDate() + 1);
                      d.setHours(9, 0, 0, 0);
                      setWhen(localInput(d));
                    }
                  }}
                  className={`rounded-lg px-4 py-1.5 text-[13px] font-bold transition ${
                    (when !== "") === later ? "bg-teal/13 text-teal-dark" : "text-muted hover:text-ink"
                  }`}
                >
                  {later ? c.whenLater : c.whenNow}
                </button>
              ))}
            </div>
            {when !== "" && (
              <input
                type="datetime-local"
                aria-label={c.whenLater}
                value={when}
                min={localInput(new Date())}
                onChange={(e) => e.target.value && setWhen(e.target.value)}
                className="rounded-lg border border-black/12 bg-white px-3 py-2 text-sm text-ink"
              />
            )}
          </div>
          {when !== "" && <p className={`mt-1 text-xs ${whenPast ? "text-danger-ink" : "text-muted"}`}>{whenPast ? c.whenPast : c.whenHint}</p>}
        </div>

        {englishRecipients > 0 && !hasEnglish && (
          <p className="rounded-lg bg-amber/15 px-3 py-2 text-sm text-amber-ink">{c.noEnglishWarning(englishRecipients)}</p>
        )}
        {feedback && (
          <p className={`rounded-lg px-3 py-2 text-sm ${feedback.ok ? "bg-green/10 text-green-ink" : "bg-red-500/10 text-danger-ink"}`}>
            {feedback.text}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={saveAsTemplate} disabled={!content.fr.subject.trim() || !content.fr.message.trim()} className="text-sm font-semibold text-teal-dark hover:underline disabled:opacity-40">
            {c.saveAsTemplate}
          </button>
          <div className="flex flex-wrap gap-2">
            <Tooltip label={c.draftKept} side="top">
              <button type="button" onClick={close} disabled={busy} className="rounded-full border border-black/12 px-4 py-2 text-sm font-medium text-ink hover:bg-black/[0.04]">
                {t.close}
              </button>
            </Tooltip>
            <button type="button" onClick={() => send(true, "fr")} disabled={busy || !ready} className="rounded-full border border-teal/40 px-4 py-2 text-sm font-medium text-teal-dark hover:bg-teal/5 disabled:opacity-40">
              {c.sendTestIn("fr")}
            </button>
            {hasEnglish && (
              <button type="button" onClick={() => send(true, "en")} disabled={busy || !ready} className="rounded-full border border-teal/40 px-4 py-2 text-sm font-medium text-teal-dark hover:bg-teal/5 disabled:opacity-40">
                {c.sendTestIn("en")}
              </button>
            )}
            <button
              type="button"
              onClick={() => send(false)}
              disabled={busy || !ready || done.current || whenPast || !count || (count.recipients === 0 && !when)}
              className="brand-gradient rounded-full px-5 py-2 text-sm font-medium text-[#ffffff] hover:opacity-90 disabled:opacity-40"
            >
              {busy ? c.sending : when ? c.schedule : c.send}
            </button>
          </div>
        </div>
      </div>

      <EmailPreviewPane
        title={`${c.previewTitle} · ${tab === "fr" ? c.tabFrench : c.tabEnglish}`}
        firstName={sampleName}
        paragraphs={preview}
        ctaLabel={cur.cta.trim() || undefined}
        promotion={type === "promotion"}
        emailLang={tab}
      />
    </div>
      {confirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" onClick={() => setConfirmation(false)}>
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-black/10 bg-white shadow-2xl"
          >
            <div className="px-5 py-4">
              <h2 className="font-display text-lg font-semibold text-ink">{when ? c.schedule : c.send}</h2>
              <p className="mt-2 text-sm text-ink">{when ? c.confirmSchedule(whenLabel, count?.recipients ?? 0) : c.confirmSend(count?.recipients ?? 0)}</p>
            </div>
            <div className="flex justify-end gap-2 border-t border-black/8 px-5 py-3">
              <button type="button" onClick={() => setConfirmation(false)} className="rounded-full border border-black/12 px-4 py-2 text-sm font-medium text-ink hover:bg-black/[0.04]">
                {t.cancel}
              </button>
              <button type="button" autoFocus onClick={() => send(false, undefined, true)} disabled={busy}
                      className="brand-gradient rounded-full px-5 py-2 text-sm font-medium text-[#ffffff] hover:opacity-90 disabled:opacity-40">
                {when ? c.schedule : c.send}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
