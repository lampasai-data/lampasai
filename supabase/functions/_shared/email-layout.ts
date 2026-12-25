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
  }</h1>`;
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
                    <p style="margin:0 0 4px 0;font-family:${BRAND_FONT};font-size:24px;font-weight:700;color:#ffffff;letter-spacing:1px;line-height:1;">Lampas .ai</p>
                    <table cellpadding="0" cellspacing="0" role="presentation">
                      <tr>
                        <td style="font-size:9px;color:#ffffff;letter-spacing:2px;text-transform:uppercase;white-space:nowrap;">Certifications Data &amp; IA</td>
                      </tr>
                    </table>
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

/** Card: white outer table, rounded corners. Carries the header full-width, then the gradient frame beneath it. */
export function emailCardOpen(): string {
  return `
        <table width="520" cellpadding="0" cellspacing="0" role="presentation"
               style="background-color:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">`;
}

export function emailCardClose(): string {
  return `
        </table>`;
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

/** Shared footer. White background (not the page's off-white) so the top rule reads as the card's own edge, not a line floating below it. */
// `replyable`: the mail carries a reply-to address (campaigns), so the
// "please do not reply" line would be wrong.
export function emailFooter(lang: "fr" | "en" = "fr", replyable = false): string {
  const contact = lang === "en" ? "Contact us" : "Contact";
  const automatic = replyable
    ? lang === "en"
      ? "You can reply to this e-mail directly."
      : "Il est possible de répondre directement à cet e-mail."
    : lang === "en"
      ? "Automatic e-mail, please do not reply."
      : "Email automatique, merci de ne pas y répondre.";
  return `
                  <tr>
                    <td style="background-color:#ffffff;padding:20px 30px 24px;text-align:center;border-top:1px solid #F0F0F0;">
                      <p style="margin:0;font-size:12px;color:#9CA3AF;">
                        © 2026 <a href="https://lampasai.com" style="color:#4A8896;text-decoration:none;font-weight:700;">Lampas .ai</a>
                        · <a href="mailto:contact@lampasai.com" style="color:#4A8896;text-decoration:none;">${contact}</a><br>
                        ${automatic}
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
