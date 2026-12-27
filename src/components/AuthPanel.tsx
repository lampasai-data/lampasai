import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth, HAS_LOGGED_IN_KEY, markGoogleAuthIntent } from "../context/AuthContext";
import { useLanguage } from "../i18n";
import { startGoogleSignIn } from "../lib/googleAuth";
import { isSupabaseConfigured } from "../lib/supabase";
import {
  getAlreadyRegisteredMessage,
  getGoogleAccountAlreadyExistsMessage,
} from "../lib/authErrors";

// Google's official sign-in mark, inline rather than an asset: it renders at
// 16x16 and the PNG it replaces weighed 250 kB - roughly a fifth of the whole
// JS bundle, downloaded by everyone who opened the auth panel.
function GoogleMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24s.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

type Mode = "signin" | "signup" | "forgot";

// Same lightweight anti-bot pattern as Contact.tsx / TrainingRequestForm.tsx
// (honeypot + time-trap) - only gated on "signup", since that's the one mode
// that actually creates a new account (a bot's real target); gating login
// the same way would risk false positives on fast password-manager autofill.
const MIN_SIGNUP_DELAY_MS = 2500;

export default function AuthPanel({
  title,
  subtitle,
  afterFreeQuota = false,
  forCourse = false,
}: {
  title?: string;
  subtitle?: string;
  // Shown where the free questions just ran out: the sign-up text then says so.
  afterFreeQuota?: boolean;
  // Opened from a course: the text speaks of the course, not of the exams.
  forCourse?: boolean;
}) {
  const {
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    googleAccountNotFound,
    dismissGoogleAccountNotFound,
    googleAccountAlreadyExists,
    dismissGoogleAccountAlreadyExists,
  } = useAuth();
  const { lang, t } = useLanguage();
  const alreadyRegisteredMessage = getAlreadyRegisteredMessage(lang);
  const googleAccountAlreadyExistsMessage = getGoogleAccountAlreadyExistsMessage(lang);
  const [mode, setMode] = useState<Mode>(() =>
    localStorage.getItem(HAS_LOGGED_IN_KEY) ? "signin" : "signup"
  );
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loadingEmail, setLoadingEmail] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [sentConfirmation, setSentConfirmation] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [tooFast, setTooFast] = useState(false);
  const mountedAt = useRef(Date.now());

  // Set by AuthContext when a Google sign-in attempt just turned out to have
  // auto-created (and then deleted again) a brand-new account - steer the
  // user toward actually signing up instead.
  useEffect(() => {
    if (!googleAccountNotFound) return;
    setMode("signup");
    setError(t.auth.googleAccountNotFoundError);
    dismissGoogleAccountNotFound();
  }, [googleAccountNotFound, dismissGoogleAccountNotFound, t]);

  // Set by AuthContext when a Google sign-in attempt from the register panel
  // resolved to an account that already existed - stays on the register
  // panel and shows a clickable link to switch to sign-in, same treatment as
  // the "email already registered" case below. This always fires after a
  // full-page reload (the OAuth redirect), where the panel's initial mode is
  // freshly recomputed from HAS_LOGGED_IN_KEY and can default back to
  // "signin" even though the user was on "Inscription" - force it back.
  useEffect(() => {
    if (!googleAccountAlreadyExists) return;
    setMode("signup");
    setError(googleAccountAlreadyExistsMessage);
    dismissGoogleAccountAlreadyExists();
  }, [googleAccountAlreadyExists, dismissGoogleAccountAlreadyExists, googleAccountAlreadyExistsMessage]);

  async function handleGoogle() {
    setError(null);
    setLoadingGoogle(true);
    markGoogleAuthIntent(mode === "signup" ? "signup" : "signin");
    await startGoogleSignIn();
    setLoadingGoogle(false);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setTooFast(false);

    if (mode === "signup") {
      const data = new FormData(e.currentTarget);
      // Honeypot: a field only bots fill in (hidden from real users via CSS).
      if (data.get("company_website")) return;
      // Time-trap: a real human takes at least a couple of seconds to fill
      // the signup form; a bot submitting instantly gets silently blocked.
      if (Date.now() - mountedAt.current < MIN_SIGNUP_DELAY_MS) {
        setTooFast(true);
        return;
      }
    }

    setLoadingEmail(true);

    if (mode === "forgot") {
      const err = await sendPasswordReset(email);
      setLoadingEmail(false);
      if (err) setError(err);
      else setResetSent(true);
      return;
    }

    const err =
      mode === "signin"
        ? await signInWithEmail(email, password)
        : await signUpWithEmail(email, password, firstName);
    // Signed in: the button stays busy until the panel goes away.
    if (err || mode === "signup") setLoadingEmail(false);
    if (err) setError(err);
    else if (mode === "signup") setSentConfirmation(true);
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="rounded-2xl border border-amber/30 bg-amber/10 p-6 text-sm text-amber">
        {t.auth.notConfigured}
      </div>
    );
  }

  const defaultTitle =
    mode === "signin" ? t.auth.titleSignin : mode === "forgot" ? t.auth.titleForgot : t.auth.titleSignup;
  const defaultSubtitle =
    mode === "signin"
      ? forCourse
        ? t.auth.subtitleSigninCourse
        : t.auth.subtitleSignin
      : mode === "forgot"
        ? t.auth.subtitleForgot
        : afterFreeQuota
          ? t.auth.subtitleSignupAfterFree
          : forCourse
            ? t.auth.subtitleSignupCourse
            : t.auth.subtitleSignup;

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-black/8 bg-white p-6 shadow-sm">
      <h3 className="pr-8 font-display text-lg font-medium text-ink">{title ?? defaultTitle}</h3>
      <p className="mt-1 text-sm leading-relaxed text-muted">{subtitle ?? defaultSubtitle}</p>

      {mode !== "forgot" && (
        <>
          <button
            type="button"
            onClick={handleGoogle}
            disabled={loadingGoogle}
            className="mt-4 flex w-full items-center justify-center gap-2.5 rounded-full border border-black/10 bg-white px-5 py-2.5 text-sm font-medium text-ink transition hover:bg-black/[0.02] disabled:opacity-60"
          >
            <GoogleMark />
            {loadingGoogle ? t.auth.googleRedirecting : t.auth.continueWithGoogle}
          </button>

          <div className="my-3.5 flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-black/10" />
            {t.auth.orByEmail}
            <span className="h-px flex-1 bg-black/10" />
          </div>
        </>
      )}

      {resetSent ? (
        <p className="rounded-xl border border-green/30 bg-green/10 p-4 text-sm text-green">
          {t.auth.resetSentMessage}
        </p>
      ) : sentConfirmation ? (
        <p className="rounded-xl border border-green/30 bg-green/10 p-4 text-sm text-green">
          {t.auth.confirmationSentMessage}
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
          {mode === "signup" && (
            <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
              <label htmlFor="auth_company_website">Company website</label>
              <input
                id="auth_company_website"
                name="company_website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
              />
            </div>
          )}
          {mode === "signup" && (
            <input
              type="text"
              required
              placeholder={t.auth.firstNamePlaceholder}
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-teal focus:outline-none"
            />
          )}
          <input
            type="email"
            required
            placeholder={t.auth.emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-teal focus:outline-none"
          />
          {mode !== "forgot" && (
            <input
              type="password"
              required
              minLength={8}
              placeholder={t.auth.passwordPlaceholder}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-teal focus:outline-none"
            />
          )}
          {mode === "signup" && <p className="-mt-1 px-1 text-xs text-muted">{t.auth.passwordHint}</p>}
          {tooFast && <p className="text-sm text-amber">{t.auth.tooFastWarning}</p>}
          {error &&
          (error === alreadyRegisteredMessage || error === googleAccountAlreadyExistsMessage) ? (
            <p className="text-sm text-red-500">
              {error}{" "}
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setPassword("");
                  setMode("signin");
                }}
                className="font-medium text-teal-dark underline-offset-2 hover:underline"
              >
                {t.auth.signInLink}
              </button>
            </p>
          ) : (
            error && <p className="text-sm text-red-500">{error}</p>
          )}
          <button
            type="submit"
            disabled={loadingEmail}
            className="brand-gradient mt-1 rounded-full px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {loadingEmail
              ? t.auth.submitLoading
              : mode === "signin"
                ? t.auth.submitSignin
                : mode === "signup"
                  ? t.auth.submitSignup
                  : t.auth.submitForgot}
          </button>

          {mode === "signin" && (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMode("forgot");
              }}
              className="text-sm font-medium text-teal-dark underline-offset-2 hover:underline"
            >
              {t.auth.forgotPasswordLink}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode(mode === "signin" ? "signup" : "signin");
            }}
            className="text-sm text-muted"
          >
            {mode === "forgot" ? (
              <span className="font-medium text-teal-dark underline-offset-2 hover:underline">
                {t.auth.backToSignin}
              </span>
            ) : mode === "signin" ? (
              <>
                {t.auth.noAccountYet}{" "}
                <span className="font-medium text-teal-dark underline-offset-2 hover:underline">
                  {t.auth.signUpLink}
                </span>
              </>
            ) : (
              <>
                {t.auth.alreadyHaveAccount}{" "}
                <span className="font-medium text-teal-dark underline-offset-2 hover:underline">
                  {t.auth.signInLink}
                </span>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
