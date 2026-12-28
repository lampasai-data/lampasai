// Draws the picture shared at the end of an exam. Nothing in it comes from
// anywhere but the run just finished and the person's own profile.

import lampasBadge from "../assets/lampas-badge.webp";
import lampasLogo from "../assets/lampas-logo.webp";

export type CardStyle = "night" | "light" | "gradient";
export type CardFormat = "wide" | "square";

export const CARD_SIZES: Record<CardFormat, { width: number; height: number }> = {
  wide: { width: 1200, height: 630 },
  square: { width: 1080, height: 1080 },
};

export interface ResultCard {
  style: CardStyle;
  format: CardFormat;
  certName: string;
  certLogo: string | null;
  /** Share of right answers and goal, in percent. */
  pct: number;
  goal: number;
  /** Null when the person chose not to appear. */
  person: { name: string | null; avatarUrl: string | null } | null;
  domains: { label: string; pct: number }[];
  texts: {
    exam: string;
    correct: string;
    points: string;
    goal: string;
    best: string;
    date: string;
    footer: string;
    site: string;
  };
}

interface Palette {
  background: [string, string];
  /** Soft lights in two corners. */
  glows: [string, string];
  ink: string;
  muted: string;
  line: string;
  panel: string;
  track: string;
  /** Gradient of the ring and of the bars. */
  accent: [string, string];
  brand: string;
}

const PALETTES: Record<CardStyle, Palette> = {
  night: {
    background: ["#14142b", "#101021"],
    glows: ["rgba(74,136,150,0.42)", "rgba(160,98,58,0.36)"],
    ink: "#ffffff",
    muted: "#b4b6c8",
    line: "rgba(255,255,255,0.14)",
    panel: "rgba(255,255,255,0.07)",
    track: "rgba(255,255,255,0.13)",
    accent: ["#6fc0d1", "#d99a68"],
    brand: "#7cc4d4",
  },
  light: {
    background: ["#fffefb", "#f7f4ec"],
    glows: ["rgba(74,136,150,0.2)", "rgba(160,98,58,0.17)"],
    ink: "#14142b",
    muted: "#5b5b70",
    line: "rgba(20,20,43,0.12)",
    panel: "rgba(255,255,255,0.8)",
    track: "rgba(20,20,43,0.09)",
    accent: ["#3f7987", "#a0623a"],
    brand: "#3a6b77",
  },
  gradient: {
    background: ["#356c7a", "#7d4e2e"],
    glows: ["rgba(255,255,255,0.12)", "rgba(20,20,43,0.22)"],
    ink: "#ffffff",
    muted: "rgba(255,255,255,0.84)",
    line: "rgba(255,255,255,0.26)",
    panel: "rgba(255,255,255,0.14)",
    track: "rgba(255,255,255,0.24)",
    accent: ["#ffffff", "#ffe6cf"],
    brand: "#ffffff",
  },
};

/** The green of a passed exam on the site, whatever the background. */
const REACHED = "#17835f";

const display = (size: number, weight = 700) => `${weight} ${size}px "Space Grotesk", system-ui, sans-serif`;
const sans = (size: number, weight = 500) => `${weight} ${size}px "Inter", system-ui, sans-serif`;

function loadImage(src: string | null | undefined, cors = false): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    // Without it a picture from another site would forbid saving the card.
    if (cors) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Text on one or two lines, shrunk until it fits. Returns the height used. */
function title(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, size: number) {
  for (let s = size; ; s -= 2) {
    ctx.font = display(s);
    const lines = [""];
    for (const word of text.split(" ")) {
      const longer = `${lines[lines.length - 1]} ${word}`.trim();
      if (ctx.measureText(longer).width <= width || !lines[lines.length - 1]) lines[lines.length - 1] = longer;
      else lines.push(word);
    }
    if ((lines.length <= 2 && lines.every((l) => ctx.measureText(l).width <= width)) || s <= 24) {
      lines.forEach((line, i) => ctx.fillText(line, x, y + s * 0.8 + i * s * 1.16, width));
      return lines.length * s * 1.16;
    }
  }
}

/** Draws the card; false if a newer drawing took over while pictures loaded. */
export async function drawResultCard(
  canvas: HTMLCanvasElement,
  card: ResultCard,
  isStale: () => boolean,
): Promise<boolean> {
  const p = PALETTES[card.style];
  const { width: W, height: H } = CARD_SIZES[card.format];
  const square = card.format === "square";
  const pad = 64;

  const [logo, certLogo, avatar] = await Promise.all([
    loadImage(card.style === "light" ? lampasLogo : lampasBadge),
    loadImage(card.certLogo),
    loadImage(card.person?.avatarUrl, true),
    // The system fonts take over if these cannot be loaded.
    ...[display(40), sans(24), sans(24, 600)].map((font) => document.fonts.load(font).catch(() => null)),
  ]) as [HTMLImageElement | null, HTMLImageElement | null, HTMLImageElement | null];
  const ctx = canvas.getContext("2d");
  if (!ctx || isStale()) return false;

  // Twice the size, so that it stays sharp once published.
  canvas.width = W * 2;
  canvas.height = H * 2;
  ctx.scale(2, 2);

  const accent = (x1: number, y1: number, x2: number, y2: number) => {
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, p.accent[0]);
    g.addColorStop(1, p.accent[1]);
    return g;
  };
  const box = (x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };
  const text = (value: string, x: number, y: number, font: string, fill: string | CanvasGradient, align: CanvasTextAlign = "left", max?: number) => {
    ctx.font = font;
    ctx.fillStyle = fill;
    ctx.textAlign = align;
    ctx.fillText(value, x, y, max);
    ctx.textAlign = "left";
  };

  /** A picture centred on a point, whole, its longest side being `size`. */
  const contain = (img: HTMLImageElement, x: number, y: number, size: number) => {
    const scale = size / Math.max(img.width, img.height);
    const [w, h] = [img.width * scale, img.height * scale];
    ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
  };

  // Background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, p.background[0]);
  bg.addColorStop(1, p.background[1]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  for (const [i, x, y] of [
    [0, W * 0.95, 0],
    [1, 0, H],
  ]) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, W * 0.62);
    glow.addColorStop(0, p.glows[i]);
    glow.addColorStop(1, p.glows[i].replace(/[\d.]+\)$/, "0)"));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  }

  // Brand and date
  if (logo) {
    // The dark logo has a white background: shown in a disc.
    ctx.save();
    ctx.beginPath();
    ctx.arc(pad + 30, 74, 30, 0, Math.PI * 2);
    if (card.style !== "light") {
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.clip();
    }
    contain(logo, pad + 30, 74, 58);
    ctx.restore();
  }
  text("Lampas", pad + 74, 85, display(32), p.ink);
  const brandWidth = ctx.measureText("Lampas ").width;
  const aiX = pad + 74 + brandWidth;
  text(".ai", aiX, 85, display(32), accent(aiX, 0, aiX + ctx.measureText(".ai").width, 0));
  text(card.texts.date, W - pad, 84, sans(22), p.muted, "right");

  // Certification
  const certY = square ? 168 : 130;
  const certWidth = square ? W - pad * 2 - 104 : 520;
  box(pad, certY, 80, 80, 20, "#ffffff");
  if (certLogo) contain(certLogo, pad + 40, certY + 40, 74);
  text(card.texts.exam, pad + 104, certY + 18, sans(22, 600), p.brand);
  ctx.fillStyle = p.ink;
  title(ctx, card.certName, pad + 104, certY + 34, certWidth, square ? 46 : 38);

  // Score ring
  const r = square ? 168 : 138;
  const cx = square ? pad + r + 16 : W - pad - r - 34;
  const cy = square ? 506 : 280;
  const stroke = 10;
  const from = -Math.PI / 2;
  ctx.lineWidth = stroke;
  ctx.strokeStyle = p.track;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  if (card.pct > 0) {
    ctx.strokeStyle = accent(cx - r, cy - r, cx + r, cy + r);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, r, from, from + (card.pct / 100) * Math.PI * 2);
    ctx.stroke();
    ctx.lineCap = "butt";
  }
  const goalAngle = from + (card.goal / 100) * Math.PI * 2;
  ctx.lineWidth = 3;
  ctx.strokeStyle = p.ink;
  ctx.beginPath();
  ctx.moveTo(cx + (r - 11) * Math.cos(goalAngle), cy + (r - 11) * Math.sin(goalAngle));
  ctx.lineTo(cx + (r + 11) * Math.cos(goalAngle), cy + (r + 11) * Math.sin(goalAngle));
  ctx.stroke();
  text(`${card.pct} %`, cx, cy + r * 0.17, display(r * 0.52), p.ink, "center");

  // Goal, under the ring or beside it
  const reached = card.pct >= card.goal;
  ctx.font = sans(22, 600);
  const pillWidth = ctx.measureText(card.texts.goal).width + (reached ? 76 : 48);
  const besideX = cx + r + 72;
  const pillX = square ? besideX : cx - pillWidth / 2;
  const pillY = square ? 552 : 456;
  box(pillX, pillY, pillWidth, 48, 24, reached ? REACHED : p.panel);
  const pillInk = reached ? "#ffffff" : p.ink;
  if (reached) {
    ctx.strokeStyle = pillInk;
    ctx.lineWidth = 3.5;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(pillX + 22, pillY + 25);
    ctx.lineTo(pillX + 29, pillY + 32);
    ctx.lineTo(pillX + 42, pillY + 17);
    ctx.stroke();
  }
  text(card.texts.goal, pillX + (reached ? 52 : 24), pillY + 32, sans(22, 600), pillInk);

  // Person and result
  const infoX = square ? besideX : pad;
  const infoY = square ? 412 : 256;
  const infoWidth = (square ? W - pad : cx - r - 40) - infoX;
  let textX = infoX;
  if (card.person) {
    const size = 92;
    const [ax, ay] = [infoX + size / 2, infoY + size / 2];
    ctx.save();
    ctx.beginPath();
    ctx.arc(ax, ay, size / 2, 0, Math.PI * 2);
    ctx.clip();
    if (avatar) {
      const side = Math.min(avatar.width, avatar.height);
      const [sx, sy] = [(avatar.width - side) / 2, (avatar.height - side) / 2];
      ctx.drawImage(avatar, sx, sy, side, side, infoX, infoY, size, size);
    } else {
      ctx.fillStyle = p.panel;
      ctx.fillRect(infoX, infoY, size, size);
      ctx.textBaseline = "middle";
      text((card.person.name?.trim()[0] ?? "L").toUpperCase(), ax, ay + 3, display(42), p.ink, "center");
      ctx.textBaseline = "alphabetic";
    }
    ctx.restore();
    ctx.lineWidth = 3;
    ctx.strokeStyle = accent(infoX, infoY, infoX + size, infoY + size);
    ctx.beginPath();
    ctx.arc(ax, ay, size / 2 + 4, 0, Math.PI * 2);
    ctx.stroke();
    textX += size + 26;
  }
  const textWidth = infoWidth - (textX - infoX);
  const name = card.person?.name;
  if (name) text(name, textX, infoY + 32, display(32), p.ink, "left", textWidth);
  text(card.texts.correct, textX, infoY + (name ? 64 : 40), sans(22, 600), p.ink, "left", textWidth);
  text(card.texts.points, textX, infoY + (name ? 92 : 70), sans(20), p.muted, "left", textWidth);

  // Best topics
  if (card.domains.length > 0) {
    const y = square ? 754 : 404;
    const w = square ? W - pad * 2 : 640;
    const step = square ? 62 : 38;
    const size = square ? 24 : 19;
    const bar = square ? 4 : 3;
    text(card.texts.best, pad, y, sans(square ? 22 : 18, 600), p.brand);
    card.domains.forEach((domain, i) => {
      const rowY = y + (square ? 46 : 36) + i * step;
      const labelWidth = square ? 360 : 260;
      const barX = pad + labelWidth + 20;
      const barWidth = w - labelWidth - 20 - 84;
      text(domain.label, pad, rowY, sans(size), p.ink, "left", labelWidth);
      box(barX, rowY - size * 0.36 - bar / 2, barWidth, bar, bar / 2, p.track);
      if (domain.pct > 0)
        box(barX, rowY - size * 0.36 - bar / 2, Math.max(bar, (barWidth * domain.pct) / 100), bar, bar / 2, accent(barX, 0, barX + barWidth, 0));
      text(`${domain.pct} %`, pad + w, rowY, sans(size, 600), p.ink, "right");
    });
  }

  // Footer
  ctx.fillStyle = p.line;
  ctx.fillRect(pad, H - 80, W - pad * 2, 1.5);
  text(card.texts.footer, pad, H - 40, sans(19), p.muted);
  text(card.texts.site, W - pad, H - 40, sans(20, 600), p.ink, "right");
  return true;
}
