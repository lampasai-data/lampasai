/**
 * Shared email chrome for all Lampas .ai transactional emails (signup
 * confirmation, expiry reminders, ...). Adapted from the Wonjo app's own
 * email-layout.ts - same brand colors (#4A8896/#7D4E2E happen to already
 * match Lampasai's --color-teal/--color-brown), same card/gradient-frame
 * structure, swapped for Lampasai's own font, logo and wordmark.
 *
 * ASSUMED LIMITATION: no mail client guarantees loading a remote font. The
 * <link> below is honored by Apple Mail/iOS; Gmail strips it and falls back
 * to the system stack. Rendering stays correct everywhere, on-brand where
 * possible.
 */

const BRAND_FONT =
  "'Space Grotesk','Trebuchet MS','Segoe UI',-apple-system,BlinkMacSystemFont,sans-serif";

/** Place in <head>: harmless where the font is ignored. */
export const EMAIL_FONT_LINK =
  '<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@700&display=swap" rel="stylesheet">';

// Same rule as update_my_first_name (migration 047): 1-40 characters, no
// link, no address, no markup. The name comes from a public sign-up form, so
// without this anyone could put a link or HTML into a mail we send.
export function cleanFirstName(firstName?: string | null): string | null {
  const name = (firstName ?? "").trim();
  if (name.length < 1 || name.length > 40 || /(https?:|www\.|@|<|>)/i.test(name)) return null;
  return name;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Uniform greeting heading. */
export function emailSalutation(firstName?: string | null, lang: "fr" | "en" = "fr"): string {
  const clean = cleanFirstName(firstName);
  const name = clean ? escapeHtml(clean) : "";
  const hello = lang === "en" ? "Hello" : "Bonjour";
  return `<h1 style="margin:0 0 14px;font-size:20px;font-weight:700;color:#14142B;">${
    name ? `${hello} ${name}` : hello
  },</h1>`;
}

export function emailHeader(): string {
  return `
            <td style="background-color:#4A8896;background:linear-gradient(135deg,#4A8896,#7D4E2E);padding:28px 40px;">
              <table cellpadding="0" cellspacing="0" role="presentation" align="center" style="margin:0 auto;">
                <tr>
                  <td valign="middle" style="padding:0 14px 0 0;">
                    <table cellpadding="0" cellspacing="0" role="presentation">
                      <tr>
                        <!-- The white disc is baked into the image rather than
                             drawn with background-color + border-radius. Dark-mode
                             clients recolour CSS backgrounds, which turned the disc
                             dark and swallowed the logo's dark ink; image pixels are
                             never inverted, so this stays legible in either mode.
                             Its corners are transparent, letting the header gradient
                             through. Served at 256px for crisp rendering at 2x. -->
                        <td width="56" height="56" align="center" valign="middle">
                          <img src="https://lampasai.com/email-logo-circle.png" alt="Lampas .ai" width="56" height="56" style="display:block;border:0;" />
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td valign="middle" style="padding:0;text-align:left;">
                    <p style="margin:0;font-family:${BRAND_FONT};font-size:24px;font-weight:700;color:#ffffff;letter-spacing:1px;line-height:1;">Lampas .ai</p>
                  </td>
                </tr>
              </table>
            </td>`;
}

/**
 * Body: a plain white cell. The frame is NOT here - it wraps the whole card
 * (see emailFrameOpen/emailFrameClose), otherwise the card border and the
 * body border would nest into two visible outlines.
 */
export function emailBody(contentHtml: string): string {
  return `
                  <tr>
                    <td style="padding:32px 30px;">
${contentHtml}
                    </td>
                  </tr>`;
}

/** Card: white outer table, rounded corners, narrower than 520px on a phone (Outlook gets a fixed width). Carries the header full-width, then the gradient frame beneath it. */
export function emailCardOpen(): string {
  return `
        <!--[if mso]><table width="520" align="center" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
        <table width="520" cellpadding="0" cellspacing="0" role="presentation"
               style="width:100%;max-width:520px;background-color:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">`;
}

export function emailCardClose(): string {
  return `
        </table>
        <!--[if mso]></td></tr></table><![endif]-->`;
}

/**
 * Gradient frame on the sides and bottom ONLY, open under the header (which
 * is already a full-width gradient - a rule running alongside it would
 * border a gradient with a gradient). Email constraint: no `border-image`,
 * so the gradient is a cell BACKGROUND and the white card sits on top of
 * it; the frame's thickness is the margin between the two. Outlook ignores
 * linear-gradient, hence the flat-color fallback via background-color.
 */
export function emailFrameOpen(): string {
  return `
          <tr>
            <td style="padding:0 0.5px 0.5px;background-color:#BBD0DA;background-image:linear-gradient(135deg,#BBD0DA,#CDBCB6);">
              <table width="100%" cellpadding="0" cellspacing="0" role="presentation"
                     style="background-color:#ffffff;border-radius:0 0 19.5px 19.5px;overflow:hidden;">`;
}

export function emailFrameClose(): string {
  return `
              </table>
            </td>
          </tr>`;
}

// Teal to brown, one colour per letter: mail clients that ignore
// background-clip:text would show a gradient text as invisible. Takes escaped
// HTML: tags are kept as they are and an entity counts as one letter. Past 80
// letters the colour changes per word, to keep the mail light.
function gradientHtml(html: string): string {
  const letters = html.replace(/<[^>]+>/g, "").replace(/&#?\w+;/g, "x").length;
  const token = letters > 80 ? /<[^>]+>|\s+|(?:&#?\w+;|[^\s<&])+/gu : /<[^>]+>|\s+|&#?\w+;|./gu;
  let at = 0;
  return html.replace(token, (part) => {
    if (part[0] === "<") return part;
    const ratio = letters > 1 ? Math.min(at / (letters - 1), 1) : 0;
    at += part.replace(/&#?\w+;/g, "x").length;
    if (!part.trim()) return part;
    const hex = [[0x4a, 0x7d], [0x88, 0x4e], [0x96, 0x2e]]
      .map(([from, to]) => Math.round(from + (to - from) * ratio).toString(16).padStart(2, "0"))
      .join("");
    return `<span style="color:#${hex};">${part}</span>`;
  });
}

const BRAND_GRADIENT_NAME = gradientHtml("Lampas .ai");

/**
 * **bold**, ~~italic~~, __underlined__, ==gradient==, [link](https://...) in an
 * already escaped text (same marks as the admin preview).
 */
export function richText(html: string): string {
  const m = /\[([^[\]]+)\]\((https:\/\/[^\s)]+)\)|(\*\*|~~|__|==)(?=\S)(.+?)\3/.exec(html);
  if (!m) return html;
  const inner = richText(m[1] ?? m[4]);
  const styled = m[1]
    ? `<a href="${m[2]}" style="color:#4A8896;text-decoration:underline;">${inner}</a>`
    : m[3] === "**"
      ? `<b>${inner}</b>`
      : m[3] === "~~"
      ? `<i>${inner}</i>`
      : m[3] === "__"
        ? `<span style="text-decoration:underline;">${inner}</span>`
        : gradientHtml(inner);
  return html.slice(0, m.index) + styled + richText(html.slice(m.index + m[0].length));
}

/** Gradient button. Label and link must already be escaped. */
export function emailButton(label: string, url: string, margin = "0", center = false): string {
  return `<table${center ? ' align="center"' : ""} cellpadding="0" cellspacing="0" role="presentation" style="margin:${margin};"><tr><td style="border-radius:999px;background-color:#3F7987;background-image:linear-gradient(135deg,#3F7987,#7D4E2E);">
  <a href="${url}" style="display:inline-block;padding:12px 28px;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;">${label}</a>
</td></tr></table>`;
}

/**
 * One paragraph of a message (already escaped), read line by line like the
 * admin preview: "---" is a rule, "# " a heading, [Text](https://...) alone a
 * button, and ":: " in front centres the line.
 */
export function messageParagraph(para: string): string {
  let out = "";
  let lines: string[] = [];
  let centered = false;
  const flush = () => {
    if (lines.length) {
      out += `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#5B5B70;${centered ? "text-align:center;" : ""}">${lines.map(richText).join("<br>")}</p>`;
    }
    lines = [];
  };
  for (const raw of para.split("\n")) {
    const center = raw.startsWith(":: ");
    const line = center ? raw.slice(3) : raw;
    const align = center ? "text-align:center;" : "";
    const button = /^\s*\[([^[\]]+)\]\((https:\/\/[^\s)]+)\)\s*$/.exec(line);
    if (/^-{3,}\s*$/.test(line)) {
      flush();
      out += '<div style="margin:8px 0 22px;border-top:1px solid #E5E7EB;font-size:0;line-height:0;">&nbsp;</div>';
    } else if (line.startsWith("# ")) {
      flush();
      out += `<h2 style="margin:6px 0 10px;font-size:17px;line-height:1.4;font-weight:700;color:#14142B;${align}">${richText(line.slice(2))}</h2>`;
    } else if (button) {
      flush();
      out += emailButton(button[1].replace(/\*\*|~~|__|==/g, ""), button[2], center ? "4px auto 16px" : "4px 0 16px", center);
      // An aligned table floats: what follows must start below it.
      if (center) out += '<div style="clear:both;font-size:0;line-height:0;">&nbsp;</div>';
    } else {
      if (center !== centered) flush();
      centered = center;
      lines.push(line);
    }
  }
  flush();
  return out;
}

/** Shared footer. White background (not the page's off-white) so the top rule reads as the card's own edge, not a line floating below it. */
// `replyable`: the mail carries a reply-to address (campaigns), so the
// "please do not reply" line would be wrong.
export function emailFooter(lang: "fr" | "en" = "fr", replyable = false): string {
  const contact = lang === "en" ? "Contact us" : "Contact";
  // Nothing to say on an e-mail that can be answered.
  const automatic = replyable
    ? ""
    : lang === "en"
      ? "Automatic e-mail, please do not reply."
      : "Email automatique, merci de ne pas y répondre.";
  return `
                  <tr>
                    <td style="background-color:#ffffff;padding:20px 30px 24px;text-align:center;border-top:1px solid #F0F0F0;">
                      <p style="margin:0;font-size:12px;color:#9CA3AF;">
                        © 2026 <a href="https://lampasai.com" style="color:#4A8896;text-decoration:none;font-weight:700;white-space:nowrap;">${BRAND_GRADIENT_NAME}</a>
                        · <a href="mailto:contact@lampasai.com" style="color:#4A8896;text-decoration:none;">${contact}</a>${automatic && `<br>
                        ${automatic}`}
                      </p>
                    </td>
                  </tr>`;
}

/** Full page wrapper: off-white background, centers the card. */
export function emailPage(cardHtml: string): string {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <!-- Declares the email light-only. Apple Mail and Outlook honour this and
         skip their automatic dark-mode inversion, which is what was flipping
         the light surfaces of this template to dark. -->
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <style>:root { color-scheme: light; supported-color-schemes: light; }</style>
    ${EMAIL_FONT_LINK}
  </head>
  <body style="margin:0;padding:32px 16px;background-color:#F8F7FF;">
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
      <tr>
        <td align="center">
${cardHtml}
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
