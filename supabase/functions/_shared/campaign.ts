import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import {
  emailPage,
  emailCardOpen,
  emailCardClose,
  emailHeader,
  emailFrameOpen,
  emailFrameClose,
  emailBody,
  emailSalutation,
  emailFooter,
  emailButton,
  messageParagraph,
} from "./email-layout.ts";
import { unsubscribeApiUrl, unsubscribePageUrl } from "./unsubscribe.ts";

// Builds and sends the e-mails written in the admin "E-mails" tab. Shared by
// admin-send-email (now, or a test) and send-scheduled-emails (at a set time).
const RESEND_FROM = "Lampas .ai <noreply@lampasai.com>";
// Replies to a campaign land in the contact inbox instead of noreply.
const REPLY_TO = Deno.env.get("CONTACT_TO") ?? "contact@lampasai.com";
const SITE_URL = "https://lampasai.com";
const BATCH_SIZE = 100; // Resend batch API limit
// Safety net against a mis-click: one send never goes beyond this.
export const MAX_RECIPIENTS = 1000;

export type Lang = "fr" | "en";

export interface Recipient {
  user_id: string;
  email: string;
  first_name: string | null;
  language: Lang;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const firstName = (name: string | null) => {
  const word = (name ?? "").trim().split(/\s+/)[0] ?? "";
  return word ? word[0].toLocaleUpperCase() + word.slice(1).toLocaleLowerCase() : "";
};

// English readers land on the English twin of a site page that has one.
const enUrl = (url: string) =>
  url.replace(
    /^(https:\/\/lampasai\.com)\/(academy(?=[/?#]|$)|(?:formations|questions|guides|cours)\/[^/?#]+)/,
    "$1/en/$2"
  );

// Links to the site carry the token of this copy (?mail=), which the site reads
// and removes on arrival (src/lib/mailClick.ts). Other links stay untouched.
function trackedUrl(url: string, token: string | null): string {
  if (!token || !/^https:\/\/lampasai\.com(?=[/?#]|$)/.test(url)) return url;
  try {
    const u = new URL(url);
    u.searchParams.set("mail", token);
    return u.toString();
  } catch {
    return url;
  }
}

interface Content {
  subject: string;
  message: string;
  cta_label?: string;
  cta_url?: string;
}

export function buildHtml(content: Content, lang: Lang, r: Recipient, unsubscribeUrl: string | null, token: string | null = null) {
  const name = firstName(r.first_name);
  // No name: a styled {prenom} would leave its empty marks in the text.
  const message = name ? content.message : content.message.replace(/(\*\*|~~|__|==)\{prenom\}\1/g, "{prenom}");
  const text = escapeHtml(
    message
      .replaceAll("{prenom}", name)
      .replace(/\]\((https:\/\/[^\s)]+)\)/g, (_, url) => `](${trackedUrl(url, token)})`)
  )
    .split(/\n{2,}/)
    // The brand name in the signature (last paragraph) wears the gradient on
    // its own, unless a gradient was already placed there by hand.
    .map((para, i, all) =>
      i === all.length - 1 && !para.includes("==") ? para.replace(/Lampas\s\.ai/g, "**==$&==**") : para
    )
    .map(messageParagraph)
    .join("");
  const cta =
    content.cta_label && content.cta_url && /^https:\/\//.test(content.cta_url)
      ? emailButton(escapeHtml(content.cta_label), escapeHtml(trackedUrl(content.cta_url, token)), "22px 0 6px")
      : "";
  const unsub = unsubscribeUrl
    ? `<p style="margin:22px 0 0;font-size:12px;color:#9CA3AF;">${
        lang === "en"
          ? "You are receiving this e-mail because you have a Lampas .ai account."
          : "Cet e-mail est envoyé aux titulaires d'un compte Lampas .ai."
      }<br>
  <a href="${unsubscribeUrl}" style="color:#9CA3AF;">${lang === "en" ? "Stop receiving our offers" : "Ne plus recevoir les offres"}</a></p>`
    : "";

  return emailPage(`
${emailCardOpen()}
        <tr>
${emailHeader()}
        </tr>
${emailFrameOpen()}
${emailBody(`${emailSalutation(r.first_name, lang)}${text}${cta}${unsub}`)}
${emailFooter(lang, true)}
${emailFrameClose()}
${emailCardClose()}
  `);
}

/** What a campaign says, as stored in admin_email_campaigns. */
export interface CampaignText {
  type: "service" | "promotion";
  subject: string;
  message: string;
  cta_label: string | null;
  cta_url: string | null;
  subject_en: string | null;
  message_en: string | null;
  cta_label_en: string | null;
}

/** People a targeting reaches right now. */
export async function findRecipients(
  supabase: SupabaseClient,
  c: { segment: string; ids: string[]; type: string; language: Lang | null }
): Promise<Recipient[]> {
  const { data, error } = await supabase.rpc("fn_email_recipients", {
    p_segment: c.segment,
    p_ids: c.ids,
    p_type: c.type,
    p_language: c.language,
  });
  if (error) throw new Error(error.message);
  return (data ?? []) as Recipient[];
}

/** Sends to everyone given. `campaignId` null: a test, whose clicks are not counted. */
export async function sendCampaign(
  supabase: SupabaseClient,
  apiKey: string,
  c: CampaignText,
  recipients: Recipient[],
  campaignId: string | null
): Promise<{ sent: number; failed: number; english: number }> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const hasEnglish = Boolean(c.subject_en && c.message_en);
  const french: Content = {
    subject: c.subject,
    message: c.message,
    cta_label: c.cta_label ?? undefined,
    cta_url: c.cta_url ?? undefined,
  };
  const english: Content = {
    subject: c.subject_en ?? "",
    message: (c.message_en ?? "").replace(/\]\((https:[^\s)]+)\)/g, (_, url) => `](${enUrl(url)})`),
    cta_label: c.cta_label_en || c.cta_label || undefined,
    cta_url: c.cta_url ? enUrl(c.cta_url) : undefined,
  };

  // One random token per copy, never linked to the person it goes to. Without
  // tokens (insert failed) the mail still leaves, its clicks just don't count.
  let tokens: string[] = [];
  if (campaignId) {
    tokens = recipients.map(() => crypto.randomUUID());
    const { error } = await supabase.from("email_link_tokens").insert(tokens.map((token) => ({ token, campaign_id: campaignId })));
    if (error) {
      console.error("Failed to store link tokens", error);
      tokens = [];
    }
  }

  const result = { sent: 0, failed: 0, english: 0 };
  for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
    const batch = await Promise.all(
      recipients.slice(i, i + BATCH_SIZE).map(async (r, k) => {
        const promo = c.type === "promotion";
        const pageUrl = promo ? await unsubscribePageUrl(SITE_URL, r.user_id) : null;
        const apiUrl = promo ? await unsubscribeApiUrl(supabaseUrl, r.user_id) : null;
        // English only when the person uses the site in English AND an English
        // version was written; otherwise French.
        const lang: Lang = r.language === "en" && hasEnglish ? "en" : "fr";
        const content = lang === "en" ? english : french;
        if (lang === "en") result.english++;
        return {
          from: RESEND_FROM,
          reply_to: REPLY_TO,
          to: r.email,
          subject: (campaignId ? "" : "[TEST] ") + content.subject,
          html: buildHtml(content, lang, r, pageUrl, tokens[i + k] ?? null),
          ...(apiUrl
            ? { headers: { "List-Unsubscribe": `<${apiUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }
            : {}),
        };
      })
    );
    try {
      const res = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify(batch),
      });
      if (!res.ok) throw new Error(await res.text());
      result.sent += batch.length;
    } catch (err) {
      result.failed += batch.length;
      console.error("Resend batch error:", err);
    }
  }
  return result;
}
