/** White check in a green disc, for what is included or validated. */
export default function CheckBadge({ className = "h-[18px] w-[18px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
      <circle cx="12" cy="12" r="12" className="fill-green" />
      <path d="M7 12.4l3.4 3.4L17 9.2" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
