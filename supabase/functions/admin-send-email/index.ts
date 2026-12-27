import { createServiceClient } from "../_shared/gumroadMatch.ts";
import { corsHeaders, jsonResponse, requireAdmin } from "../_shared/admin.ts";
import { logAdminAction } from "../_shared/audit.ts";
import { findRecipients, MAX_RECIPIENTS, sendCampaign, type Lang, type Recipient } from "../_shared/campaign.ts";

// E-mails sent from the admin "E-mails" tab to one person, a hand-picked
// selection or a segment. Admin only (JWT checked by requireAdmin). Addresses
// never reach the browser: the segment is resolved here with the service role.
// verify_jwt stays on (a real signed-in admin calls this).
const SEGMENTS = [
  "selection",
  "all",
  "paying",
  "voucher_active",
  "voucher_expiring",
  "expiring_48h",
  "access_expiring",
  "paid_inactive",
  "voucher_expired",
  "recently_expired",
  "hot_leads",
  "dormant",
];

interface Body {
  type?: "service" | "promotion";
  subject?: string;
  message?: string;
  cta_label?: string;
  cta_url?: string;
  // Optional English version, sent to people who use the site in English
  // (everyone else, and anyone without an English version, gets the French).
  subject_en?: string;
  message_en?: string;
  cta_label_en?: string;
  // Narrow the targeting to one language.
  language?: "fr" | "en" | null;
  segment?: string;
  ids?: string[];
  // To keep the e-mail and send it at that time (ISO date). The type is given
  // here instead of in `type`, so that a version of this function that knows
  // nothing of scheduling refuses the request rather than sending at once.
  scheduled?: { type?: "service" | "promotion"; at?: string };
  test?: boolean;
  test_language?: "fr" | "en";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  const supabase = createServiceClient();
  const auth = await requireAdmin(supabase, req);
  if ("response" in auth) return auth.response;

  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) return jsonResponse({ error: "RESEND_API_KEY is not set" }, 500);

  const c = (await req.json()) as Body;
  const asked = c.scheduled ? c.scheduled.type : c.type;
  const type: "service" | "promotion" | null =
    asked === "promotion" ? "promotion" : asked === "service" ? "service" : null;
  const subject = (c.subject ?? "").trim();
  const message = (c.message ?? "").trim();
  const segment = c.segment ?? "";
  if (!type) return jsonResponse({ error: "Invalid type" }, 400);
  if (!subject || subject.length > 150) return jsonResponse({ error: "Subject required (150 characters max)" }, 400);
  if (!message || message.length > 5000) return jsonResponse({ error: "Message required (5000 characters max)" }, 400);
  if (!SEGMENTS.includes(segment)) return jsonResponse({ error: "Invalid segment" }, 400);
  const subjectEn = (c.subject_en ?? "").trim();
  const messageEn = (c.message_en ?? "").trim();
  if (subjectEn.length > 150 || messageEn.length > 5000) {
    return jsonResponse({ error: "English version too long" }, 400);
  }
  const hasEnglish = subjectEn !== "" && messageEn !== "";
  const languageFilter: Lang | null = c.language === "fr" || c.language === "en" ? c.language : null;
  if (c.cta_url && !/^https:\/\//.test(c.cta_url)) {
    return jsonResponse({ error: "The button link must start with https://" }, 400);
  }

  const text = {
    type,
    subject,
    message,
    cta_label: c.cta_label || null,
    cta_url: c.cta_url || null,
    subject_en: hasEnglish ? subjectEn : null,
    message_en: hasEnglish ? messageEn : null,
    cta_label_en: hasEnglish ? c.cta_label_en || null : null,
  };
  const ids = c.ids ?? [];

  if (c.test) {
    // A test only ever goes to the admin's own address, in the chosen language.
    const { data: me } = await supabase.from("profiles").select("first_name").eq("id", auth.user.id).maybeSingle();
    const language: Lang = c.test_language === "en" ? "en" : "fr";
    const result = await sendCampaign(
      supabase,
      apiKey,
      text,
      [{ user_id: auth.user.id, email: auth.user.email, first_name: me?.first_name ?? null, language }],
      null
    );
    await logAdminAction(supabase, auth.user.email, {
      action: "email_test_sent",
      targetType: "email",
      targetLabel: subject,
      detail: { language },
    });
    return jsonResponse({ ok: result.failed === 0, recipients: 1, ...result, english_without_version: 0 });
  }

  const row = { ...text, language_filter: languageFilter, segment, recipient_ids: segment === "selection" ? ids : [] };

  if (c.scheduled) {
    const at = new Date(c.scheduled.at ?? "");
    if (Number.isNaN(at.getTime()) || at.getTime() <= Date.now()) {
      return jsonResponse({ error: "The sending time must be in the future" }, 400);
    }
    // Who gets it is worked out when it leaves (send-scheduled-emails).
    const { error } = await supabase
      .from("admin_email_campaigns")
      .insert({ ...row, status: "scheduled", scheduled_at: at.toISOString() });
    if (error) return jsonResponse({ error: error.message }, 500);
    await logAdminAction(supabase, auth.user.email, {
      action: "email_scheduled",
      targetType: "email",
      targetLabel: subject,
      detail: { type, segment, language_filter: languageFilter, scheduled_at: at.toISOString() },
    });
    return jsonResponse({ ok: true, scheduled_at: at.toISOString() });
  }

  let recipients: Recipient[];
  try {
    recipients = await findRecipients(supabase, { segment, ids, type, language: languageFilter });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
  if (recipients.length === 0) return jsonResponse({ error: "No recipient for this targeting" }, 400);
  if (recipients.length > MAX_RECIPIENTS) {
    return jsonResponse({ error: `Too many recipients (${recipients.length}, max ${MAX_RECIPIENTS})` }, 400);
  }

  const { data: campaign, error: insertError } = await supabase
    .from("admin_email_campaigns")
    .insert({ ...row, status: "sending", recipients: recipients.length })
    .select("id")
    .single();
  if (insertError) return jsonResponse({ error: insertError.message }, 500);

  const { sent, failed, english } = await sendCampaign(supabase, apiKey, text, recipients, campaign.id);
  await supabase
    .from("admin_email_campaigns")
    .update({ status: sent > 0 ? "sent" : "failed", sent, failed, sent_at: new Date().toISOString() })
    .eq("id", campaign.id);

  await logAdminAction(supabase, auth.user.email, {
    action: "email_sent",
    targetType: "email",
    targetLabel: subject,
    detail: { type, segment, language_filter: languageFilter, recipients: recipients.length, sent, failed },
  });

  return jsonResponse({
    ok: failed === 0,
    recipients: recipients.length,
    sent,
    failed,
    english,
    // English speakers who got the French version because no English text was written.
    english_without_version: hasEnglish ? 0 : recipients.filter((r) => r.language === "en").length,
  });
});
