import { useEffect, useRef, useState, type ReactNode } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import Avatar from "../components/Avatar";
import AvatarCropper from "../components/AvatarCropper";
import BackLink from "../components/BackLink";
import Preferences from "../components/Preferences";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../i18n";
import { localize } from "../lib/i18nText";
import {
  getPurchasedCertificationIds,
  listCertifications,
  type CertificationSummary,
  type PurchasedCertificationAccess,
} from "../lib/quizData";
import { deleteMyAccount, getNameChangedAt, removeMyAvatar, saveMyAvatar, updateMyFirstName } from "../lib/profile";
import { USER_T } from "../userAreaI18n";

const MAX_FILE = 10 * 1024 * 1024;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export default function Profile() {
  const { user, ready, profile, isAdmin, reloadProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const t = USER_T[lang].profile;
  const locale = lang === "fr" ? "fr-FR" : "en-GB";

  const fileInput = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<File | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMsg, setPhotoMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [name, setName] = useState(profile?.first_name ?? "");
  const [changedAt, setChangedAt] = useState<string | null>(null);
  const [nameBusy, setNameBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [nameMsg, setNameMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setName((n) => n || profile?.first_name || "");
  }, [profile?.first_name]);

  useEffect(() => {
    if (user) getNameChangedAt(user.id).then(setChangedAt);
  }, [user]);

  const [certs, setCerts] = useState<CertificationSummary[]>([]);
  const [access, setAccess] = useState<Map<string, PurchasedCertificationAccess>>(new Map());
  useEffect(() => {
    listCertifications().then(setCerts);
  }, []);
  useEffect(() => {
    if (user) getPurchasedCertificationIds(user.id).then(setAccess);
  }, [user]);

  if (!ready) return null;
  if (!user) return <Navigate to="/formations" replace />;

  const unlockAt = changedAt ? new Date(new Date(changedAt).getTime() + WEEK_MS) : null;
  const locked = unlockAt !== null && unlockAt.getTime() > Date.now() && !isAdmin;
  const fmt = (d: Date) => d.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });

  function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    setPhotoMsg(null);
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setPhotoMsg({ ok: false, text: t.notAnImage });
    if (file.size > MAX_FILE) return setPhotoMsg({ ok: false, text: t.tooBig });
    setPicked(file);
  }

  async function savePhoto(blob: Blob) {
    setPhotoBusy(true);
    const ok = await saveMyAvatar(user!.id, blob);
    if (ok) await reloadProfile();
    setPhotoBusy(false);
    setPicked(null);
    setPhotoMsg({ ok, text: ok ? t.photoSaved : t.photoError });
  }

  async function removePhoto() {
    setPhotoBusy(true);
    const ok = await removeMyAvatar(user!.id);
    if (ok) await reloadProfile();
    setPhotoBusy(false);
    setPhotoMsg({ ok, text: ok ? t.photoRemoved : t.photoError });
  }

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    setNameBusy(true);
    setNameMsg(null);
    const result = await updateMyFirstName(name);
    if (result.status === "ok") {
      await reloadProfile();
      setChangedAt(new Date().toISOString());
      setNameMsg({ ok: true, text: t.nameSaved });
    } else if (result.status === "unchanged") {
      setNameMsg(null);
    } else if (result.status === "rate_limited") {
      setNameMsg({ ok: false, text: t.nameLocked(fmt(new Date(result.nextChangeAt || Date.now() + WEEK_MS))) });
    } else if (result.status === "invalid") {
      setNameMsg({ ok: false, text: t.nameInvalid });
    } else {
      setNameMsg({ ok: false, text: t.nameError });
    }
    setNameBusy(false);
  }

  const isPro = profile?.plan === "pro";
  const memberSince = user.created_at
    ? new Date(user.created_at).toLocaleDateString(locale, { month: "long", year: "numeric" })
    : null;

  return (
    <section className="mx-auto w-full max-w-4xl px-6 pt-8 pb-20">
      <BackLink to="/formations" label={t.back} />

      <header className="mt-8 flex items-center gap-5 sm:gap-6">
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={photoBusy}
          aria-label={profile?.avatar_url ? t.changePhoto : t.addPhoto}
          title={profile?.avatar_url ? t.changePhoto : t.addPhoto}
          className="group brand-gradient relative shrink-0 rounded-full p-[1.5px] disabled:opacity-60"
        >
          <span className="block rounded-full bg-white">
            <Avatar src={profile?.avatar_url} firstName={profile?.first_name} email={user.email} size={88} />
          </span>
          <span className="absolute right-0 bottom-0 flex h-8 w-8 items-center justify-center rounded-full border border-black/10 bg-white text-teal-dark shadow-sm transition group-hover:bg-teal group-hover:text-[#ffffff]">
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
              <path d="M4 8h3l1.5-2h7L17 8h3v11H4V8z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
              <circle cx="12" cy="13" r="3" stroke="currentColor" strokeWidth="2" />
            </svg>
          </span>
        </button>
        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={pickFile} className="hidden" />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="font-display text-2xl font-semibold text-ink [overflow-wrap:anywhere] sm:text-3xl">{profile?.first_name ?? t.title}</h1>
            {isPro && <span className="rounded-full bg-teal/12 px-2.5 py-0.5 text-xs font-semibold text-teal-dark">{t.planPro}</span>}
          </div>
          {memberSince && <p className="mt-1 text-sm text-muted">{t.memberSince(memberSince)}</p>}
          {profile?.avatar_url && (
            <button type="button" onClick={removePhoto} disabled={photoBusy} className="mt-1.5 text-sm text-muted underline-offset-4 hover:text-ink hover:underline disabled:opacity-50">
              {t.removePhoto}
            </button>
          )}
          {photoMsg && (
            <p role="status" className={`mt-1.5 text-sm ${photoMsg.ok ? "text-green-ink" : "text-danger-ink"}`}>
              {photoMsg.text}
            </p>
          )}
        </div>
      </header>

      <div className="mt-10 divide-y divide-black/8 border-t border-black/8">
        <Block title={t.nameTitle}>
          <div className="divide-y divide-black/8 rounded-2xl border border-black/8 bg-white shadow-sm">
            <form onSubmit={saveName} className="p-5">
              <label htmlFor="first-name" className="block text-sm font-medium text-ink">
                {t.nameLabel}
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  id="first-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={40}
                  disabled={locked || nameBusy}
                  autoComplete="given-name"
                  className="min-w-0 flex-1 rounded-xl border border-black/15 bg-white px-4 py-2.5 text-sm text-ink outline-none transition focus:border-teal focus:ring-2 focus:ring-teal/20 disabled:bg-black/[0.04] disabled:text-muted"
                />
                {/* Only once there is something to save. */}
                {!locked && name.trim() !== "" && name.trim() !== (profile?.first_name ?? "") && (
                  <button
                    type="submit"
                    disabled={nameBusy}
                    className="brand-gradient shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-40"
                  >
                    {nameBusy ? t.saving : t.save}
                  </button>
                )}
              </div>
              <p className="mt-2 text-xs text-muted">{locked && unlockAt ? t.nameLocked(fmt(unlockAt)) : t.nameHint}</p>
              {nameMsg && (
                <p role="status" className={`mt-2 text-sm ${nameMsg.ok ? "text-green-ink" : "text-danger-ink"}`}>
                  {nameMsg.text}
                </p>
              )}
            </form>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 p-5">
              <span className="text-sm font-medium text-ink">{t.emailTitle}</span>
              <span className="text-sm text-muted [overflow-wrap:anywhere]">{user.email}</span>
            </div>
          </div>
        </Block>

        <Block title={t.prefsTitle}>
          <Preferences />
        </Block>

        {!isAdmin && (
          <Block title={t.accountTitle}>
            <button
              type="button"
              onClick={() => setDeleting(true)}
              className="rounded-full border border-red-500/35 px-4 py-2 text-sm font-semibold text-danger-ink transition hover:border-[#e5484d] hover:bg-[#e5484d] hover:text-[#ffffff]"
            >
              {t.dangerButton}
            </button>
          </Block>
        )}
      </div>

      {deleting && (
        <DeleteAccountDialog
          activeAccess={certs
            .filter((c) => isPro || access.has(c.id))
            .map((c) => {
              const a = access.get(c.id);
              return `${localize(c.name, lang)}${a ? ` (${fmt(new Date(a.expiresAt))})` : ""}`;
            })}
          onClose={() => setDeleting(false)}
          onDeleted={async () => {
            await signOut();
            navigate("/", { replace: true });
          }}
        />
      )}

      {picked && <AvatarCropper file={picked} busy={photoBusy} onCancel={() => setPicked(null)} onConfirm={savePhoto} />}
    </section>
  );
}

/** One group of settings: its name on the left, its content on the right (stacked on a phone). */
function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 py-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
      <h2 className="font-display text-base font-semibold text-ink">{title}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

// Typed confirmation, then the deletion itself. The word is checked again on
// the server.
function DeleteAccountDialog({
  activeAccess,
  onClose,
  onDeleted,
}: {
  activeAccess: string[];
  onClose: () => void;
  onDeleted: () => Promise<void>;
}) {
  const { lang } = useLanguage();
  const t = USER_T[lang].profile;
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const confirmed = typed.trim().toUpperCase() === t.deleteConfirmWord;

  async function run() {
    setBusy(true);
    setError(false);
    const ok = await deleteMyAccount(t.deleteConfirmWord);
    if (!ok) {
      setBusy(false);
      setError(true);
      return;
    }
    await onDeleted();
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 px-4" onClick={busy ? undefined : onClose}>
      <div
        role="dialog"
        aria-label={t.deleteModalTitle}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
      >
        <h2 className="font-display text-lg font-semibold text-ink">{t.deleteModalTitle}</h2>
        <p className="mt-3 text-sm text-muted">{t.dangerText}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink">
          {t.deleteItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>

        {activeAccess.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber/40 bg-amber/10 px-4 py-3 text-sm">
            <p className="font-semibold text-amber-ink">{t.deleteActiveAccess}</p>
            <ul className="mt-1 list-disc pl-5 text-ink">
              {activeAccess.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </div>
        )}

        <label htmlFor="delete-confirm" className="mt-5 block text-xs font-bold text-ink">
          {t.deleteTypeToConfirm(t.deleteConfirmWord)}
        </label>
        <input
          id="delete-confirm"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          autoComplete="off"
          className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-4 py-2.5 text-sm text-ink outline-none transition focus:border-red-400 focus:ring-2 focus:ring-red-200"
        />
        {error && <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-danger-ink">{t.deleteError}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-full border border-black/12 px-4 py-2 text-sm font-medium text-ink hover:bg-black/[0.04] disabled:opacity-50"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={run}
            disabled={!confirmed || busy}
            className="rounded-full bg-[#e5484d] px-5 py-2 text-sm font-semibold text-[#ffffff] hover:opacity-90 disabled:opacity-40"
          >
            {busy ? t.deleting : t.deleteConfirmButton}
          </button>
        </div>
      </div>
    </div>
  );
}
