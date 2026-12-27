import { createServiceClient } from "../_shared/gumroadMatch.ts";
import { ADMIN_EMAIL, jsonResponse } from "../_shared/admin.ts";
import { logAdminAction } from "../_shared/audit.ts";
import { findRecipients, MAX_RECIPIENTS, sendCampaign, type CampaignText, type Lang } from "../_shared/campaign.ts";

// Sends the admin e-mails whose time has come. Called every minute by pg_cron,
// only when one is due (see 076_email_schedule_clicks.sql). Deployed with
// --no-verify-jwt: the caller proves itself with the same shared secret as the
// expiry sweep.
interface Due extends CampaignText {
  id: string;
  segment: string;
  language_filter: Lang | null;
  recipient_ids: string[];
}

Deno.serve(async (req) => {
  const secret = req.headers.get("X-Reminder-Secret");
  if (!secret || secret !== Deno.env.get("EXPIRY_REMINDER_SECRET")) {
    return new Response("Unauthorized", { status: 401 });
  }
  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) return jsonResponse({ error: "RESEND_API_KEY is not set" }, 500);

  const supabase = createServiceClient();
  // Taking the rows and marking them is one single update: two calls at the
  // same time can never send the same e-mail twice.
  const { data, error } = await supabase
    .from("admin_email_campaigns")
    .update({ status: "sending" })
    .eq("status", "scheduled")
    .is("trashed_at", null)
    .lte("scheduled_at", new Date().toISOString())
    .select("*");
  if (error) return jsonResponse({ error: error.message }, 500);

  for (const c of (data ?? []) as Due[]) {
    let recipients = 0;
    let sent = 0;
    let failed = 0;
    try {
      const people = await findRecipients(supabase, {
        segment: c.segment,
        ids: c.recipient_ids,
        type: c.type,
        language: c.language_filter,
      });
      recipients = people.length;
      if (recipients > 0 && recipients <= MAX_RECIPIENTS) {
        ({ sent, failed } = await sendCampaign(supabase, apiKey, c, people, c.id));
      }
    } catch (err) {
      console.error("Scheduled e-mail failed", c.id, err);
    }
    await supabase
      .from("admin_email_campaigns")
      .update({ status: sent > 0 ? "sent" : "failed", recipients, sent, failed, sent_at: new Date().toISOString() })
      .eq("id", c.id);
    await logAdminAction(supabase, ADMIN_EMAIL, {
      action: "email_sent",
      targetType: "email",
      targetLabel: c.subject,
      detail: { type: c.type, segment: c.segment, language_filter: c.language_filter, recipients, sent, failed, scheduled: true },
    });
  }
  return jsonResponse({ campaigns: data?.length ?? 0 });
});
