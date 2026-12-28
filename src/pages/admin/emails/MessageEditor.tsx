import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useLanguage } from "../../../i18n";
import Tooltip from "../../../components/Tooltip";
import { EMAIL_T } from "../../../i18n/adminEmails";

// The message stays plain text: a style is a pair of marks around the words
// (**bold**, ~~italic~~, __underlined__, ==gradient==), read by EmailPreview and by the
// sending code (richText in email-layout.ts). [Text](https://…) alone on its
// line is a button, inside a sentence it is a link. In front of a line, "• " is
// a bullet, "# " a heading, ":: " centres it; "---" alone is a rule.
const btn = "flex h-8 w-8 items-center justify-center rounded-md text-ink transition hover:bg-black/[0.06]";
const field = "min-w-0 rounded-lg border border-black/12 bg-white px-3 py-2 text-sm text-ink";

const Icon = ({ children, stroke = "currentColor" }: { children: ReactNode; stroke?: string }) => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

// A rule or a button carries no text style.
const isPlain = (line: string) => !/^(?::: )?(?:-{3,}|\[[^[\]]+\]\(https:\/\/[^\s)]+\))\s*$/.test(line);

export default function MessageEditor({
  value,
  onChange,
  textLang,
  placeholder,
}: {
  value: string;
  onChange: (next: string) => void;
  textLang: "fr" | "en";
  placeholder?: string;
}) {
  const { lang } = useLanguage();
  const f = EMAIL_T[lang].format;
  const ref = useRef<HTMLTextAreaElement>(null);
  const [link, setLink] = useState<{ label: string; url: string; start: number; end: number } | null>(null);

  // Typed in as if by hand, so that Ctrl+Z undoes it.
  function replace(start: number, end: number, text: string, selStart: number, selEnd: number) {
    const el = ref.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(start, end);
    if (document.execCommand("insertText", false, text)) {
      el.setSelectionRange(selStart, selEnd);
      return;
    }
    onChange(value.slice(0, start) + text + value.slice(end));
    requestAnimationFrame(() => el.setSelectionRange(selStart, selEnd));
  }

  function style(mark: string) {
    const el = ref.current;
    if (!el) return;
    let { selectionStart: start, selectionEnd: end } = el;
    // Nothing selected: the word under the cursor.
    if (start === end) {
      while (start > 0 && /[^\s*~_=,;:!?()«»"]/.test(value[start - 1])) start--;
      while (end < value.length && /[^\s*~_=,;:!?()«»"]/.test(value[end])) end++;
    }
    while (start < end && /\s/.test(value[start])) start++;
    while (end > start && /\s/.test(value[end - 1])) end--;
    if (start === end) return el.focus();
    const text = value.slice(start, end);
    const n = mark.length;
    // Already styled: the same button takes the style off.
    if (value.slice(start - n, start) === mark && value.slice(end, end + n) === mark) {
      return replace(start - n, end + n, text, start - n, end - n);
    }
    if (text.length > 2 * n && text.startsWith(mark) && text.endsWith(mark) && !text.includes("\n")) {
      return replace(start, end, text.slice(n, -n), start, end - 2 * n);
    }
    // A style never runs over a line break: each line gets its own marks.
    const lines = text.split("\n");
    const next = lines.map((l) => (isPlain(l) ? l.replace(/^(\s*(?::: )?(?:• |# )?)(\S.*?)(\s*)$/, `$1${mark}$2${mark}$3`) : l)).join("\n");
    if (lines.length === 1 && next.startsWith(mark)) replace(start, end, next, start + n, end + n);
    else replace(start, end, next, start, start + next.length);
  }

  // Bullet, heading and centring belong to whole lines. A line is a bullet or
  // a heading, not both; either can be centred.
  function lineStyle(kind: "• " | "# " | ":: ") {
    const el = ref.current;
    if (!el) return;
    const start = value.lastIndexOf("\n", el.selectionStart - 1) + 1;
    const stop = value.indexOf("\n", el.selectionEnd);
    const end = stop === -1 ? value.length : stop;
    const lines = value
      .slice(start, end)
      .split("\n")
      .map((l) => {
        const [, center = "", mark = "", text = ""] = /^(:: )?(• |# |- )?(.*)$/.exec(l) ?? [];
        return { center, mark, text };
      });
    const has = (l: (typeof lines)[number]) => (kind === ":: " ? l.center : l.mark) === kind;
    const filled = lines.filter((l) => l.text.trim());
    const on = filled.length > 0 && filled.every(has);
    const next = lines
      .map((l) => {
        if (!l.text.trim() && lines.length > 1) return l.center + l.mark + l.text;
        if (kind === ":: ") return (on ? "" : kind) + l.mark + l.text;
        return l.center + (on ? "" : kind) + l.text;
      })
      .join("\n");
    replace(start, end, next, lines.length === 1 ? start + next.length : start, start + next.length);
  }

  function rule() {
    const el = ref.current;
    if (!el) return;
    const stop = value.indexOf("\n", el.selectionEnd);
    const at = stop === -1 ? value.length : stop;
    const before = value.slice(0, at).replace(/\n+$/, "") === "" ? "" : "\n\n";
    const text = `${before}---${value.slice(at).startsWith("\n\n") ? "" : "\n\n"}`;
    replace(at, at, text, at + text.length, at + text.length);
  }

  function openLink() {
    const el = ref.current;
    if (!el) return;
    const picked = value.slice(el.selectionStart, el.selectionEnd).replace(/[[\]\n]/g, " ").trim();
    setLink({ label: picked, url: "", start: el.selectionStart, end: el.selectionEnd });
  }

  // The button takes a line of its own, below the line of the cursor (or in
  // place of the selected text).
  const linkReady = link !== null && link.label.trim() !== "" && /^https:\/\/[^\s()]+$/.test(link.url.trim());
  function addButton() {
    if (!link || !linkReady) return;
    let { start, end } = link;
    if (start === end) {
      const stop = value.indexOf("\n", start);
      start = end = stop === -1 ? value.length : stop;
    }
    const before = value.slice(0, start);
    const after = value.slice(end);
    const text =
      (before === "" || before.endsWith("\n") ? "" : "\n") +
      `[${link.label.replace(/[[\]]/g, "").trim()}](${link.url.trim()})` +
      (after === "" || after.startsWith("\n") ? "" : "\n");
    setLink(null);
    replace(start, end, text, start + text.length, start + text.length);
  }
  const enterAdds = (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addButton();
    }
    if (e.key === "Escape") setLink(null);
  };

  return (
    <div className="rounded-lg border border-black/12 bg-white focus-within:border-teal">
      {/* Keeps the selection in the text while a button is clicked. */}
      <div role="toolbar" aria-label={f.toolbar} className="flex flex-wrap gap-0.5 border-b border-black/8 p-1" onMouseDown={(e) => e.preventDefault()}>
        <Tooltip label={f.bold} side="top" keys="Ctrl+B" align="start">
          <button type="button" className={btn} aria-label={f.bold} onClick={() => style("**")}>
            <Icon>
              <path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8" />
            </Icon>
          </button>
        </Tooltip>
        <Tooltip label={f.italic} side="top" keys="Ctrl+I">
          <button type="button" className={btn} aria-label={f.italic} onClick={() => style("~~")}>
            <Icon>
              <path d="M19 4h-9M14 20H5M15 4 9 20" />
            </Icon>
          </button>
        </Tooltip>
        <Tooltip label={f.underline} side="top" keys="Ctrl+U">
          <button type="button" className={btn} aria-label={f.underline} onClick={() => style("__")}>
            <Icon>
              <path d="M6 4v6a6 6 0 0 0 12 0V4" />
              <path d="M4 20h16" />
            </Icon>
          </button>
        </Tooltip>
        <Tooltip label={f.gradient} side="top">
          <button type="button" className={btn} aria-label={f.gradient} onClick={() => style("==")}>
            <Icon stroke="url(#editor-gradient)">
              <defs>
                <linearGradient id="editor-gradient" gradientUnits="userSpaceOnUse" x1="4" y1="4" x2="20" y2="20">
                  <stop stopColor="#4A8896" />
                  <stop offset="1" stopColor="#B0703F" />
                </linearGradient>
              </defs>
              <path d="M4 20h16" />
              <path d="m6 16 6-12 6 12" />
              <path d="M8 12h8" />
            </Icon>
          </button>
        </Tooltip>
        <span className="mx-1 my-1.5 w-px bg-black/10" aria-hidden="true" />
        <Tooltip label={f.heading} side="top">
          <button type="button" className={btn} aria-label={f.heading} onClick={() => lineStyle("# ")}>
            <Icon>
              <path d="M6 4v16M18 4v16M6 12h12" />
            </Icon>
          </button>
        </Tooltip>
        <Tooltip label={f.list} side="top">
          <button type="button" className={btn} aria-label={f.list} onClick={() => lineStyle("• ")}>
            <Icon>
              <path d="M3 5h.01M3 12h.01M3 19h.01M8 5h13M8 12h13M8 19h13" />
            </Icon>
          </button>
        </Tooltip>
        <Tooltip label={f.center} side="top">
          <button type="button" className={btn} aria-label={f.center} onClick={() => lineStyle(":: ")}>
            <Icon>
              <path d="M21 5H3M17 12H7M19 19H5" />
            </Icon>
          </button>
        </Tooltip>
        <Tooltip label={f.rule} side="top">
          <button type="button" className={btn} aria-label={f.rule} onClick={rule}>
            <Icon>
              <path d="M3 12h18" />
              <path d="M8 5h8M8 19h8" strokeOpacity="0.35" />
            </Icon>
          </button>
        </Tooltip>
        <span className="mx-1 my-1.5 w-px bg-black/10" aria-hidden="true" />
        <Tooltip label={f.button} side="top">
          <button type="button" className={btn} aria-label={f.button} aria-expanded={link !== null} onClick={() => (link ? setLink(null) : openLink())}>
            <Icon>
              <path d="M14 4.1 12 6M5.1 8l-2.9-.8M6 12l-1.9 2M7.2 2.2 8 5.1" />
              <path d="M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z" />
            </Icon>
          </button>
        </Tooltip>
      </div>
      {link && (
        <div className="grid grid-cols-1 gap-2 border-b border-black/8 p-2 sm:grid-cols-[1fr_1fr_auto]">
          <input autoFocus value={link.label} maxLength={60} placeholder={f.buttonText} aria-label={f.buttonText} onKeyDown={enterAdds} onChange={(e) => setLink({ ...link, label: e.target.value })} className={field} />
          <input type="url" value={link.url} placeholder="https://lampasai.com/academy" aria-label={f.buttonLink} onKeyDown={enterAdds} onChange={(e) => setLink({ ...link, url: e.target.value })} className={field} />
          <button type="button" disabled={!linkReady} onClick={addButton} className="brand-gradient rounded-full px-4 py-2 text-sm font-medium text-[#ffffff] hover:opacity-90 disabled:opacity-40">
            {f.add}
          </button>
        </div>
      )}
      <textarea
        ref={ref}
        value={value}
        rows={10}
        maxLength={5000}
        lang={textLang}
        spellCheck
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          const mark = (e.ctrlKey || e.metaKey) && !e.altKey ? { b: "**", i: "~~", u: "__" }[e.key.toLowerCase()] : undefined;
          if (!mark) return;
          e.preventDefault();
          style(mark);
        }}
        className="block w-full rounded-b-lg bg-transparent px-3 py-2 text-sm text-ink outline-none"
      />
    </div>
  );
}
