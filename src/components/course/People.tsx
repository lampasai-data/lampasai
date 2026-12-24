// Small flat illustrations of people for the course diagrams: a bust in a
// round frame, each with its own hair, skin tone and top so a team reads as
// distinct people. Fixed colours, so they look the same in both themes.

export type PersonLook = {
  skin: string;
  hair: string;
  top: string;
  style: "short" | "long" | "bun" | "curly";
};

export const LOOKS: Record<string, PersonLook> = {
  alice: { skin: "#f2c9a6", hair: "#3b2a22", top: "#4a8896", style: "long" },
  brice: { skin: "#c58c62", hair: "#1f1a1d", top: "#7d4e2e", style: "short" },
  chloe: { skin: "#8a5a3c", hair: "#191416", top: "#e0a33a", style: "curly" },
  toi: { skin: "#e8b98f", hair: "#5a3a26", top: "#3a6b77", style: "bun" },
};

function Hair({ look }: { look: PersonLook }) {
  const fill = look.hair;
  if (look.style === "long")
    return (
      <>
        <path d="M19.5 28c0-9 5.6-15 12.5-15s12.5 6 12.5 15v13h-4.5V29c-3-1-6-3.4-8-6.6-2 3.2-5 5.6-8 6.6v12h-4.5z" fill={fill} />
      </>
    );
  if (look.style === "bun")
    return (
      <>
        <circle cx="32" cy="12.5" r="5" fill={fill} />
        <path d="M20.5 27.5c0-8 5.2-13 11.5-13s11.5 5 11.5 13c-2.4-3.6-6.6-5.6-11.5-5.6s-9.1 2-11.5 5.6z" fill={fill} />
      </>
    );
  if (look.style === "curly")
    return (
      <g fill={fill}>
        <circle cx="24" cy="20" r="5.2" />
        <circle cx="32" cy="16.5" r="5.8" />
        <circle cx="40" cy="20" r="5.2" />
        <circle cx="21.5" cy="26" r="4" />
        <circle cx="42.5" cy="26" r="4" />
      </g>
    );
  return <path d="M20.5 27c0-8 5.2-12.8 11.5-12.8S43.5 19 43.5 27c-1.6-2.8-4.4-4.6-7.6-5.2-1 1.6-3.4 2.6-6.4 2.6-3.6 0-6.5-1-7.4-2.4-.8.9-1.4 2.2-1.6 5z" fill={fill} />;
}

export function Person({ look, size = 46, label }: { look: PersonLook; size?: number; label?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        <clipPath id={`frame-${look.top.slice(1)}-${look.style}`}>
          <circle cx="32" cy="32" r="32" />
        </clipPath>
      </defs>
      <g clipPath={`url(#frame-${look.top.slice(1)}-${look.style})`}>
        <rect width="64" height="64" fill="#e9f1f3" />
        <path d="M10 66c0-13 9.8-22 22-22s22 9 22 22z" fill={look.top} />
        <rect x="28" y="36" width="8" height="9" rx="3" fill={look.skin} />
        <circle cx="32" cy="28" r="11" fill={look.skin} />
        <Hair look={look} />
        <circle cx="28" cy="29" r="1.2" fill="#2a1f1a" />
        <circle cx="36" cy="29" r="1.2" fill="#2a1f1a" />
        <path d="M29 33.2c1.8 1.4 4.2 1.4 6 0" fill="none" stroke="#2a1f1a" strokeWidth="1.3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** A person with their name under the portrait. */
export function Named({ who, name, size = 46 }: { who: keyof typeof LOOKS; name: string; size?: number }) {
  return (
    <figure className="flex flex-col items-center gap-1.5">
      <Person look={LOOKS[who]} size={size} />
      <figcaption className="text-xs font-medium text-ink/80">{name}</figcaption>
    </figure>
  );
}
