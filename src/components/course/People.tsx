/** @jsxImportSource ../../lib/words */
// The people of the course diagrams, as portraits. Generated: nobody real.
const FACES = {
  alice: "/cours/equipe/alice.webp",
  brice: "/cours/equipe/brice.webp",
  chloe: "/cours/equipe/chloe.webp",
  toi: "/cours/equipe/toi.webp",
};

/** A person with their name under the portrait. */
export function Named({ who, name, size = 64 }: { who: keyof typeof FACES; name: string; size?: number }) {
  return (
    <figure className="flex shrink-0 flex-col items-center gap-1.5">
      <img src={FACES[who]} width={size} height={size} alt="" className="block rounded-full object-cover" style={{ width: size, height: size }} />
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
