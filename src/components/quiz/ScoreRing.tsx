import { motion } from "motion/react";

/**
 * Score as a ring rather than a bare fraction: the percentage is what the
 * verdict is actually based on, and "51/60" forced the reader to work it out.
 * The tick on the ring is the goal, the same marker language as the per-rubric
 * bars below, and the colour uses the same three bands.
 */
export default function ScoreRing({
  pct,
  goal,
  className = "h-32 w-32",
}: {
  pct: number;
  goal: number;
  className?: string;
}) {
  const R = 52;
  const C = 2 * Math.PI * R;
  const colour = pct >= goal ? "var(--color-green)" : pct >= 40 ? "var(--color-ochre)" : "#ef4444";
  const a = ((goal / 100) * 360 - 90) * (Math.PI / 180);
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label={`${pct}%`}>
      <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(0,0,0,0.07)" strokeWidth="5" />
      <motion.circle
        cx="60"
        cy="60"
        r={R}
        fill="none"
        stroke={colour}
        strokeWidth="5"
        strokeLinecap="round"
        transform="rotate(-90 60 60)"
        strokeDasharray={C}
        initial={{ strokeDashoffset: C }}
        animate={{ strokeDashoffset: C - (pct / 100) * C }}
        transition={{ duration: 0.9, ease: "easeOut" }}
      />
      <line
        x1={60 + (R - 6) * Math.cos(a)}
        y1={60 + (R - 6) * Math.sin(a)}
        x2={60 + (R + 6) * Math.cos(a)}
        y2={60 + (R + 6) * Math.sin(a)}
        stroke="var(--color-ink)"
        strokeWidth="1.5"
      />
      <text
        x="60"
        y="60"
        textAnchor="middle"
        dominantBaseline="central"
        className="font-display"
        style={{ fontSize: 26, fontWeight: 700, fill: "var(--color-ink)" }}
      >
        {pct}%
      </text>
    </svg>
  );
}
