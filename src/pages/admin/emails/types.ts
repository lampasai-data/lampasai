export interface EmailTemplate {
  id: string;
  category: string;
  name: string;
  subject: string;
  body: string;
  subject_en: string | null;
  body_en: string | null;
  cta_label: string | null;
  cta_label_en: string | null;
  cta_url: string | null;
  created_at: string;
  updated_at: string;
  trashed_at: string | null;
}

export interface EmailCampaign {
  id: string;
  type: "service" | "promotion";
  subject: string;
  message: string;
  cta_label: string | null;
  cta_url: string | null;
  subject_en: string | null;
  message_en: string | null;
  cta_label_en: string | null;
  language_filter: string | null;
  segment: string;
  status: "scheduled" | "sending" | "sent" | "failed" | "cancelled";
  scheduled_at: string | null;
  sent_at: string | null;
  recipient_ids: string[];
  recipients: number;
  sent: number;
  failed: number;
  created_at: string;
  trashed_at: string | null;
}

/** People who opened the site from an e-mail, in total and per page. */
export interface EmailClicks {
  campaign_id: string;
  people: number;
  pages: Record<string, number>;
}

export interface EmailsApi {
  templates: EmailTemplate[];
  campaigns: EmailCampaign[];
  clicks: EmailClicks[];
  trashedTemplates: EmailTemplate[];
  trashedCampaigns: EmailCampaign[];
  /** How many people; the list itself is read by its tab. */
  unsubscribed: number;
  error: string | null;
  reload: () => Promise<void>;
}

// Texts the admin writes are plain text: blank line = new paragraph.
export const toParagraphs = (text: string) => text.split(/\n{2,}/).filter((p) => p.trim() !== "");
