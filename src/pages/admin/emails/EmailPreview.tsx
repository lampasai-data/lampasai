import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { useLanguage } from "../../../i18n";
import { EMAIL_T } from "../../../i18n/adminEmails";

const gradient = "bg-[linear-gradient(90deg,#4A8896,#7D4E2E)] bg-clip-text box-decoration-clone text-transparent";
const BRAND = <b className={`${gradient} whitespace-nowrap`}>Lampas .ai</b>;

// Same marks as richText in the sending code: **bold**, ~~italic~~,
// __underlined__, ==gradient==, [link](https://…).
function rich(text: string): ReactNode {
  const m = /\[([^[\]]+)\]\((https:\/\/[^\s)]+)\)|(\*\*|~~|__|==)(?=\S)(.+?)\3/.exec(text);
  if (!m) return text;
  const inner = rich(m[1] ?? m[4]);
  return (
    <>
      {text.slice(0, m.index)}
      {m[1] ? (
        <u className="text-[#4A8896]">{inner}</u>
      ) : m[3] === "**" ? (
        <b>{inner}</b>
      ) : m[3] === "~~" ? (
        <i>{inner}</i>
      ) : m[3] === "__" ? (
        <u>{inner}</u>
      ) : (
        <span className={gradient}>{inner}</span>
      )}
      {rich(text.slice(m.index + m[0].length))}
    </>
  );
}

const Button = ({ children }: { children: ReactNode }) => (
  <span className="inline-block rounded-full bg-[linear-gradient(135deg,#3F7987,#7D4E2E)] px-6 py-2.5 text-sm font-semibold text-[#ffffff]">{children}</span>
);

// A paragraph read line by line, like messageParagraph in the sending code:
// "---" is a rule, "# " a heading, [Text](https://…) alone a button, and ":: "
// in front centres the line.
const BUTTON_LINE = /^\s*\[([^[\]]+)\]\(https:\/\/[^\s)]+\)\s*$/;
interface Block {
  kind: "text" | "title" | "button" | "rule";
  center: boolean;
  lines: string[];
}
function blocks(para: string): Block[] {
  const out: Block[] = [];
  for (const raw of para.split("\n")) {
    const center = raw.startsWith(":: ");
    const line = center ? raw.slice(3) : raw;
    const label = BUTTON_LINE.exec(line)?.[1];
    const last = out[out.length - 1];
    if (/^-{3,}\s*$/.test(line)) out.push({ kind: "rule", center, lines: [] });
    else if (line.startsWith("# ")) out.push({ kind: "title", center, lines: [line.slice(2)] });
    else if (label) out.push({ kind: "button", center, lines: [label.replace(/\*\*|~~|__|==/g, "")] });
    else if (last?.kind === "text" && last.center === center) last.lines.push(line);
    else out.push({ kind: "text", center, lines: [line] });
  }
  return out;
}

function BlockView({ block }: { block: Block }) {
  const align = block.center ? "text-center" : "";
  if (block.kind === "rule") return <hr className="mt-2 mb-5 border-t border-[#E5E7EB]" />;
  if (block.kind === "title") return <h5 className={`m-0 mt-1.5 mb-2.5 text-[17px] leading-snug font-bold ${align}`}>{rich(block.lines[0])}</h5>;
  if (block.kind === "button")
    return (
      <p className={`m-0 mb-3.5 ${align}`}>
        <Button>{block.lines[0]}</Button>
      </p>
    );
  return (
    <p className={`m-0 mb-3 text-sm leading-relaxed text-[#5B5B70] ${align}`}>
      {block.lines.map((line, j, all) => (
        <span key={j}>
          {rich(line)}
          {j < all.length - 1 && <br />}
        </span>
      ))}
    </p>
  );
}

// The brand name in the signature (last paragraph) wears the gradient on its
// own, unless a gradient was already placed there by hand.
const sign = (para: string) => (para.includes("==") ? para : para.replace(/Lampas\s\.ai/g, "**==$&==**"));

// Look of the real e-mail (same brand header, card and footer as the sending
// code). Always light, whatever the admin theme: an inbox is not themed, so
// colours here are fixed hex values rather than theme tokens.
export default function EmailPreview({
  firstName,
  paragraphs,
  ctaLabel,
  promotion = false,
  emailLang,
  wide = false,
}: {
  firstName: string;
  paragraphs: string[];
  ctaLabel?: string;
  promotion?: boolean;
  // Language of the e-mail itself (not of the admin UI): greeting and footer follow it.
  emailLang?: "fr" | "en";
  // Width of an inbox on a computer instead of a narrow card.
  wide?: boolean;
}) {
  const { lang } = useLanguage();
  const p = EMAIL_T[emailLang ?? lang].preview;
  return (
    <div className={`mx-auto w-full ${wide ? "max-w-[584px]" : "max-w-[420px]"} overflow-hidden rounded-2xl border border-[#e6e4de] bg-[#f8f7ff] p-3 text-[#14142B]`}>
      <div className="overflow-hidden rounded-xl bg-[#ffffff] shadow-sm">
        <div className="flex items-center justify-center gap-3.5 bg-[linear-gradient(135deg,#4A8896,#7D4E2E)] px-6 py-6 text-[#ffffff]">
          <img src="/email-logo-circle.png" alt="" className="h-14 w-14" />
          <p className="m-0 font-display text-2xl leading-none font-bold tracking-[1px]">Lampas .ai</p>
        </div>
        <div className="px-6 py-5">
          <h4 className="m-0 mb-3 text-[19px] font-bold">
            {p.hello}
            {firstName ? ` ${firstName}` : ""},
          </h4>
          {paragraphs.length === 0 ? (
            <p className="m-0 text-sm text-[#9CA3AF]">{p.example}</p>
          ) : (
            paragraphs.flatMap((para, i) =>
              blocks(i === paragraphs.length - 1 ? sign(para) : para).map((block, k) => <BlockView key={`${i}-${k}`} block={block} />)
            )
          )}
          {ctaLabel && (
            <p className="m-0 mt-2">
              <Button>{ctaLabel}</Button>
            </p>
          )}
          {promotion && (
            <p className="m-0 mt-5 text-xs leading-relaxed text-[#9CA3AF]">
              {p.unsubscribeFooter}
              <br />
              <u>{p.unsubscribe}</u>
            </p>
          )}
        </div>
        <div className="border-t border-[#F0F0F0] px-6 py-4 text-center text-xs text-[#9CA3AF]">
          © 2026 {BRAND} · <u>Contact</u>
        </div>
      </div>
    </div>
  );
}

const SCREENS = { mobile: 375, desktop: 584 } as const;

/** The preview with its title and a phone / computer switch. The computer width is scaled down to fit the column. */
export function EmailPreviewPane({ title, ...email }: { title: ReactNode } & Omit<ComponentProps<typeof EmailPreview>, "wide">) {
  const { lang } = useLanguage();
  const f = EMAIL_T[lang].format;
  const [screen, setScreen] = useState<keyof typeof SCREENS>("desktop");
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  useEffect(() => {
    if (!box.current) return;
    const seen = new ResizeObserver(([entry]) => setRoom(entry.contentRect.width));
    seen.observe(box.current);
    return () => seen.disconnect();
  }, []);
  const width = SCREENS[screen];

  return (
    <div className="xl:sticky xl:top-4 xl:self-start">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-xs font-bold tracking-wide text-muted uppercase">{title}</p>
        <div className="flex gap-0.5 rounded-lg border border-black/8 bg-white p-0.5">
          {(["desktop", "mobile"] as const).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={screen === id}
              onClick={() => setScreen(id)}
              className={`rounded-md px-2.5 py-1 text-xs font-bold transition ${screen === id ? "bg-teal/13 text-teal-dark" : "text-muted hover:text-ink"}`}
            >
              {id === "mobile" ? f.mobile : f.desktop}
            </button>
          ))}
        </div>
      </div>
      <div ref={box} className="overflow-hidden">
        <div className="mx-auto" style={{ width, zoom: room ? Math.min(1, room / width) : undefined }}>
          <EmailPreview {...email} wide={screen === "desktop"} />
        </div>
      </div>
    </div>
  );
}
