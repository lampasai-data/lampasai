import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useLanguage } from "../i18n";
import { useAuth } from "../context/AuthContext";
import { localePath } from "../lib/localePath";
import { joinClass } from "../lib/classes";
import AuthPanel from "../components/AuthPanel";

// Where a learner lands after scanning the class QR code (/rejoindre/<code>),
// or types the code (/rejoindre). Signed out: sign in or create an account
// first; then the class is joined and its space opened (/classe/<id>).

const T = {
  fr: {
    title: "Rejoindre une classe",
    lead: "Saisir le code donné par le formateur, ou scanner le QR code projeté en cours.",
    codeLabel: "Code de la classe",
    join: "Rejoindre",
    signInTitle: "Rejoindre la classe",
    signInText: (code: string) => `Connexion ou création d'un compte pour rejoindre la classe (code ${code}). C'est gratuit.`,
    signInPanel: "Le compte garde la progression dans les formations de la classe.",
    joining: "Inscription en cours…",
    invalidTitle: "Ce code ne fonctionne pas",
    invalidText: "À vérifier auprès du formateur : la classe est peut-être terminée.",
    retry: "Essayer un autre code",
    error: "Une erreur est survenue. Merci de réessayer dans un instant.",
  },
  en: {
    title: "Join a class",
    lead: "Enter the code your teacher gave you, or scan the QR code shown in class.",
    codeLabel: "Class code",
    join: "Join",
    signInTitle: "Join your class",
    signInText: (code: string) => `Sign in or create your account to join the class (code ${code}). It's free.`,
    signInPanel: "Your account keeps your progress in the class's courses.",
    joining: "Joining…",
    invalidTitle: "This code doesn't work",
    invalidText: "Check it with your teacher: the class may be over.",
    retry: "Try another code",
    error: "Something went wrong. Please try again in a moment.",
  },
};

export default function JoinClass() {
  const { code: rawCode } = useParams();
  const code = (rawCode ?? "").trim().toUpperCase();
  const { lang } = useLanguage();
  const t = T[lang];
  const navigate = useNavigate();
  const { user, ready, refreshPurchases } = useAuth();
  const [typed, setTyped] = useState("");
  const [state, setState] = useState<"idle" | "joining" | "invalid" | "error">("idle");
  const tried = useRef<string | null>(null);

  useEffect(() => {
    if (!code || !user) return;
    const key = `${user.id}:${code}`;
    if (tried.current === key) return;
    tried.current = key;
    setState("joining");
    joinClass(code)
      .then((cls) => {
        if (!cls) {
          setState("invalid");
          return;
        }
        // The class may have opened certification preps: screens re-read accesses.
        if (cls.certification_ids.length) refreshPurchases();
        navigate(`${localePath(`/classe/${cls.class_id}`, lang)}?bienvenue`, { replace: true });
      })
      .catch(() => setState("error"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, user]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const clean = typed.trim().toUpperCase();
    if (clean) navigate(localePath(`/rejoindre/${clean}`, lang));
  }

  const card = "rounded-3xl border border-black/[0.06] bg-white px-6 py-8 shadow-sm sm:px-10 sm:py-10";

  return (
    <section className="mx-auto max-w-3xl px-6 pt-12 pb-24">
      {!code || state === "invalid" ? (
        <div className={card}>
          {state === "invalid" ? (
            <>
              <h1 className="font-display text-2xl font-semibold text-ink">{t.invalidTitle}</h1>
              <p className="mt-2 text-muted">{t.invalidText}</p>
            </>
          ) : (
            <>
              <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">{t.title}</h1>
              <p className="mt-2 text-muted">{t.lead}</p>
            </>
          )}
          <form onSubmit={submit} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <label className="flex-1">
              <span className="sr-only">{t.codeLabel}</span>
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value.toUpperCase())}
                placeholder={t.codeLabel}
                maxLength={12}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 font-mono text-lg tracking-[0.2em] text-ink uppercase placeholder:font-sans placeholder:text-base placeholder:tracking-normal placeholder:normal-case focus:border-teal focus:outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={!typed.trim()}
              className="brand-gradient rounded-full px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
            >
              {state === "invalid" ? t.retry : t.join}
            </button>
          </form>
        </div>
      ) : !ready || state === "joining" ? (
        <p className="py-16 text-center text-muted">{t.joining}</p>
      ) : !user ? (
        <div className={`${card} grid gap-8 md:grid-cols-[1fr_1.1fr] md:items-center`}>
          <div>
            <p className="font-mono text-sm font-semibold tracking-[0.2em] text-teal-dark">{code}</p>
            <h1 className="mt-2 font-display text-2xl font-semibold text-ink">{t.signInTitle}</h1>
            <p className="mt-3 leading-relaxed text-ink/80">{t.signInText(code)}</p>
          </div>
          <AuthPanel subtitle={t.signInPanel} />
        </div>
      ) : state === "error" ? (
        <div className={card}>
          <p className="text-ink">{t.error}</p>
        </div>
      ) : null}
    </section>
  );
}
