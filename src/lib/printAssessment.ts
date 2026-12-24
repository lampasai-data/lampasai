import { blockTitle, questionLabels, type Assessment } from "./assessments";
import { totalPoints } from "./autograde";

// Paper version of an exam: opens the browser's print dialog, where "Save as
// PDF" gives a file. Questions only, never the answer key. Set tight, with one
// writing line per command, so a full exam holds on about three pages.

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const rich = (s: string) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");
const pts = (n: number) => `${n.toLocaleString("fr-FR")} pt${n >= 2 ? "s" : ""}`;

export function printAssessment(a: Assessment, className: string, minutes: number, showPoints: boolean): boolean {
  const win = window.open("", "_blank");
  if (!win) return false;
  const visible = (q: { hide_points?: boolean }) => showPoints && !q.hide_points;
  const labels = questionLabels(a.content.parts);
  const parts = a.content.parts
    .map(
      (p) =>
        `<h2>${esc(p.title)} ${p.blocks.every((b) => b.questions.every(visible)) ? `<small>${pts(totalPoints(p.blocks.flatMap((b) => b.questions)))}</small>` : ""}</h2>${p.note ? `<p class="note">${rich(p.note)}</p>` : ""}` +
        p.blocks
          .map(
            (b, i) =>
              (b.title ? `<h3>${esc(blockTitle(p, i))}</h3>` : "") +
              b.questions
                .map((q) => {
                  const body =
                    q.kind === "choice"
                      ? `<ol type="A"${(q.options ?? []).every((o) => o.replace(/`/g, "").length <= 16) ? ' class="short"' : ""}>${(q.options ?? []).map((o) => `<li>${rich(o)}</li>`).join("")}</ol>`
                      : q.kind === "file"
                        ? ""
                        : `<div class="line"></div>`;
                  return `<div class="q"><p><b>${labels[q.id]}</b> ${rich(q.text)} ${visible(q) ? `<small>(${pts(q.points)})</small>` : ""}</p>${body}</div>`;
                })
                .join("") +
              (b.proof?.label ? `<p class="note">À joindre : ${rich(b.proof.label.replace(/^\p{Lu}(?=\p{Ll})/u, (c) => c.toLowerCase()))}</p>` : "")
          )
          .join("")
    )
    .join("");
  win.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(a.title)}</title><style>
@page{margin:12mm 14mm}body{font:9.5pt/1.3 Georgia,serif;color:#111;max-width:182mm;margin:0 auto}
h1{font-size:17pt;margin:0 0 1mm}h2{font-size:12.5pt;border-bottom:1.2pt solid #111;margin:5mm 0 1.5mm;padding-bottom:.5mm}h3{font-size:10.5pt;margin:3mm 0 .8mm}h2,h3,h2+.note{break-after:avoid}
p{margin:0}small{font-weight:400;font-size:8.5pt;color:#555}code{font:8.8pt Consolas,monospace;background:#f1f1f1;padding:0 .8mm}
.id{display:flex;gap:10mm;margin:4mm 0}.id span{flex:1;border-bottom:.5pt solid #111;padding-bottom:1mm}
.q{break-inside:avoid;margin:1.1mm 0}.q small{white-space:nowrap}ol{margin:.6mm 0 0;padding-left:7mm;display:grid;grid-template-columns:1fr 1fr;column-gap:8mm}ol.short{grid-template-columns:repeat(4,1fr)}
.line{height:5.6mm;border-bottom:.5pt dotted #888}.note{color:#444;font-style:italic;font-size:8.8pt;margin-top:1mm}
</style></head><body><h1>${esc(a.title)}</h1><p>${className ? `${esc(className)}, ` : ""}${minutes} minutes${showPoints ? `, sur ${a.max_points.toLocaleString("fr-FR")} points` : ""}</p>
<div class="id"><span>Nom :</span><span>Prénom :</span></div>${parts}</body></html>`);
  win.document.close();
  win.focus();
  win.setTimeout(() => win.print(), 300);
  return true;
}
