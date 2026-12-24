import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { EXAM_QUESTION_COUNTS } from "../../data/certificationDomains";
import { CERT_LOGOS } from "../../data/certLogos";
import { useCertPrices } from "../../lib/certPrices";
import { localePath } from "../../lib/localePath";
import { getPurchasedCertificationIds } from "../../lib/quizData";
import { supabase } from "../../lib/supabase";

// What comes after a course that leads to a certification: a few free
// questions, then the paid exam preparation. This only links to them: finishing
// a course gives no access, and someone who already has it (purchase, voucher
// or class) goes straight back to their preparation.

const CERT_AFTER: Record<string, { slug: string; code: string }> = {
  "power-bi": { slug: "power-bi", code: "PL-300" },
};

const T = {
  fr: {
    title: (code: string) => `La suite : prépare la certification ${code}`,
    text: "Tu as les bases. La certification de Microsoft les fait reconnaître, et va plus loin que ce cours.",
    free: "Gratuit",
    freeTitle: "Teste-toi sur 10 questions",
    freeText: "Du même type qu'à l'examen, avec la réponse et l'explication.",
    freeCta: "Essayer gratuitement",
    paid: (price: string) => `${price} pour 3 mois`,
    paidTitle: "Entraîne-toi en conditions d'examen",
    paidText: (n: number) => `${n} questions corrigées, autant d'essais que tu veux. Cet accès n'est pas compris dans le cours.`,
    paidCta: "Voir la préparation",
    ownedText: "Ton accès à la préparation est déjà ouvert.",
    ownedCta: "Continuer ma préparation",
  },
  en: {
    title: (code: string) => `Next: prepare for the ${code} certification`,
    text: "You've got the basics. Microsoft's certification proves them, and goes further than this course.",
    free: "Free",
    freeTitle: "Try 10 questions",
    freeText: "The same kind as in the exam, with the answer and explanation.",
    freeCta: "Try for free",
    paid: (price: string) => `${price} for 3 months`,
    paidTitle: "Practise in exam conditions",
    paidText: (n: number) => `${n} questions with explanations, unlimited attempts. This access isn't included in the course.`,
    paidCta: "See the preparation",
    ownedText: "Your access to the preparation is already open.",
    ownedCta: "Continue my preparation",
  },
};

export default function CertificationNext({ course, lang }: { course: string; lang: "fr" | "en" }) {
  const cert = CERT_AFTER[course];
  const t = T[lang];
  const { user, profile } = useAuth();
  const userId = user?.id;
  const prices = useCertPrices(lang);
  // null until known, so the offer is never flashed at someone who already paid.
  const [owned, setOwned] = useState<boolean | null>(null);

  useEffect(() => {
    if (!cert) return;
    if (!userId || !supabase) {
      setOwned(false);
      return;
    }
    let cancelled = false;
    Promise.all([getPurchasedCertificationIds(userId), supabase.from("certifications").select("id").eq("slug", cert.slug).maybeSingle()])
      .then(([mine, { data }]) => !cancelled && setOwned(Boolean(data && mine.has(data.id as string))))
      .catch(() => !cancelled && setOwned(false));
    return () => {
      cancelled = true;
    };
  }, [cert, userId]);

  if (!cert || owned === null || (userId && !profile) || !prices.ready) return null;
  const access = owned || profile?.plan === "pro";
  const prep = localePath(`/formations/${cert.slug}`, lang);

  return (
    <section className="rounded-2xl border border-black/8 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ffffff] p-2 ring-1 ring-black/[0.08]">
          <img src={CERT_LOGOS[cert.slug]} alt="" className="h-full w-full object-contain" />
        </span>
        <div>
          <h2 className="font-display text-lg font-semibold leading-snug text-ink">{t.title(cert.code)}</h2>
          <p className="mt-1 leading-relaxed text-ink/80">{access ? t.ownedText : t.text}</p>
        </div>
      </div>
      {access ? (
        <Link to={prep} className="brand-gradient mt-5 inline-flex rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90">
          {t.ownedCta}
        </Link>
      ) : (
        <div className="mt-5 grid gap-6 border-t border-black/[0.07] pt-5 sm:grid-cols-2">
          <div className="flex flex-col items-start">
            <p className="text-sm font-semibold text-green-ink">{t.free}</p>
            <p className="mt-1 font-display font-semibold text-ink">{t.freeTitle}</p>
            <p className="mt-1.5 mb-4 text-[0.95rem] leading-relaxed text-ink/80">{t.freeText}</p>
            <Link
              to={localePath(`/questions/${cert.slug}`, lang)}
              className="mt-auto rounded-full border border-teal/40 px-5 py-2.5 text-sm font-medium text-teal-dark transition hover:bg-teal/10"
            >
              {t.freeCta}
            </Link>
          </div>
          <div className="flex flex-col items-start">
            <p className="text-sm font-semibold text-brown-ink">{t.paid(prices.price(cert.slug))}</p>
            <p className="mt-1 font-display font-semibold text-ink">{t.paidTitle}</p>
            <p className="mt-1.5 mb-4 text-[0.95rem] leading-relaxed text-ink/80">{t.paidText(EXAM_QUESTION_COUNTS[cert.slug])}</p>
            <Link to={prep} className="brand-gradient mt-auto rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90">
              {t.paidCta}
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
