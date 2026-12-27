import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { CERT_LOGOS } from "../../data/certLogos";
import { useCertPrices } from "../../lib/certPrices";
import { FREE_QUESTION_LIMIT } from "../../lib/freeQuota";
import { localePath } from "../../lib/localePath";
import { getPurchasedCertificationIds } from "../../lib/quizData";
import { supabase } from "../../lib/supabase";

// What comes after a course that leads to a certification: its page, where the
// free mode and the paid exam mode are offered. This only links to it: finishing
// a course gives no access, and someone who already has it (purchase, voucher
// or class) goes straight back to their preparation.

const CERT_AFTER: Record<string, { slug: string; code: string }> = {
  "power-bi": { slug: "power-bi", code: "PL-300" },
};

const T = {
  fr: {
    title: (code: string) => `La suite : prépare la certification ${code}`,
    text: "Les bases sont là. La certification de Microsoft les fait reconnaître.",
    offer: (price: string) => `${FREE_QUESTION_LIMIT} questions gratuites pour commencer, puis accès complet à ${price} pour 3 mois.`,
    cta: (code: string) => `Continuer vers la ${code}`,
    ownedText: "L'accès à la préparation est déjà ouvert.",
    ownedCta: "Continuer ma préparation",
  },
  en: {
    title: (code: string) => `Next: prepare for the ${code} certification`,
    text: "You've got the basics. Microsoft's certification proves them.",
    offer: (price: string) => `${FREE_QUESTION_LIMIT} free questions to start, then full access for ${price} for 3 months.`,
    cta: (code: string) => `Continue to the ${code}`,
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
          {!access && <p className="leading-relaxed text-ink/80">{t.offer(prices.price(cert.slug))}</p>}
        </div>
      </div>
      <Link to={prep} className="brand-gradient mt-5 inline-flex rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90">
        {access ? t.ownedCta : t.cta(cert.code)}
      </Link>
    </section>
  );
}
