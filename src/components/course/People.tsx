/** @jsxImportSource ../../lib/words */
import { useId } from "react";

// The people of the course diagrams, as portraits. Generated: nobody real.
// The reader ("toi") is a plain figure: it can be anyone.
const FACES = {
  alice: "/cours/equipe/alice.webp",
  brice: "/cours/equipe/brice.webp",
  chloe: "/cours/equipe/chloe.webp",
};

const GITHUB = "M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z";

/** The symbol of the reader, of Alice or of GitHub, inside a drawing: a disc of radius `r`. */
export function Badge({ who, x, y, r }: { who: "Toi" | "Alice" | "GitHub"; x: number; y: number; r: number }) {
  const clip = useId();
  if (who === "GitHub") return <path d={GITHUB} transform={`translate(${x - r} ${y - r}) scale(${r / 8})`} className="fill-ink" />;
  return (
    <g>
      <clipPath id={clip}><circle cx={x} cy={y} r={r} /></clipPath>
      <g clipPath={`url(#${clip})`}>
        {who === "Alice" ? (
          <image href={FACES.alice} x={x - r} y={y - r} width={2 * r} height={2 * r} preserveAspectRatio="xMidYMid slice" />
        ) : (
          <>
            <circle cx={x} cy={y} r={r} className="fill-teal/20" />
            <circle cx={x} cy={y - r * 0.22} r={r * 0.34} className="fill-teal-dark" />
            <ellipse cx={x} cy={y + r * 0.86} rx={r * 0.64} ry={r * 0.6} className="fill-teal-dark" />
          </>
        )}
      </g>
    </g>
  );
}

/** A person with their name under the portrait. */
export function Named({ who, name, size = 64 }: { who: keyof typeof FACES | "toi"; name: string; size?: number }) {
  return (
    <figure className="flex shrink-0 flex-col items-center gap-1.5">
      {who === "toi" ? (
        <svg viewBox="0 0 64 64" width={size} height={size} className="block" aria-hidden="true"><Badge who="Toi" x={32} y={32} r={32} /></svg>
      ) : (
        <img src={FACES[who]} width={size} height={size} alt="" className="block rounded-full object-cover" style={{ width: size, height: size }} />
      )}
      <figcaption className="text-xs font-medium text-ink/80">{name}</figcaption>
    </figure>
  );
}

// The three readers of a report, photographed at work. Generated portraits:
// nobody real.
const JOBS = {
  executive: "/cours/power-bi/executif.webp",
  analyst: "/cours/power-bi/analyste.webp",
  field: "/cours/power-bi/operationnel.webp",
};

export type Job = keyof typeof JOBS;

/** A reader of the report, at work. Decorative: the title below says who. */
export function Reader({ job }: { job: Job }) {
  return <img src={JOBS[job]} width={800} height={400} alt="" className="block h-auto w-full" />;
}
