import type { ReactNode } from "react";

// Icon of a line of the programme, on a course's presentation page ("arts" in
// the lesson, one name per line of the list).

const ART: Record<string, ReactNode> = {
  history: <><path d="M4 12a8 8 0 1 0 2.600-5.900L4 8.500" /><path d="M4 4v4.500h4.500M12 8v4.200l3 1.800" /></>,
  install: <><path d="M12 4v10m-4-3.800 4 3.800 4-3.800" /><path d="M4.500 15v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3" /></>,
  share: <><path d="M7 18.500a4 4 0 0 1-.500-8A5.800 5.800 0 0 1 17.600 9.600 4.500 4.500 0 0 1 17 18.500" /><path d="M12 20v-7.500m-2.800 2.600L12 12.300l2.800 2.800" /></>,
  branch: <><circle cx="6.500" cy="5.500" r="2.300" /><circle cx="6.500" cy="18.500" r="2.300" /><circle cx="17.500" cy="7.500" r="2.300" /><path d="M6.500 7.800v8.400M17.500 9.800c0 4.200-5 4.400-9.200 6.900" /></>,
  undo: <><path d="M8.500 5 4.500 9l4 4" /><path d="M4.500 9H14a5.500 5.500 0 0 1 0 11H8.500" /></>,
  team: <><circle cx="9" cy="8" r="3.300" /><path d="M2.800 19.500c.5-3.500 3-5.300 6.200-5.300s5.700 1.800 6.200 5.300M15.800 5a3.300 3.300 0 0 1 0 6M18 14.700c1.900.7 3 2.300 3.300 4.800" /></>,
  terminal: <><rect x="3" y="4.500" width="18" height="15" rx="2.500" /><path d="m7 9.500 3 2.500-3 2.500M12.500 15H17" /></>,
  folder: <path d="M3.500 7a2 2 0 0 1 2-2h3.700l2.300 2.500h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z" />,
  lock: <><rect x="5" y="10.500" width="14" height="9.500" rx="2.200" /><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500M12 14.300v2" /></>,
  pipe: <><rect x="2.800" y="8" width="6" height="8" rx="1.600" /><rect x="15.200" y="8" width="6" height="8" rx="1.600" /><path d="M8.800 12h5.700m-2-2.200 2.200 2.200-2.200 2.200" /></>,
  activity: <path d="M3 12.500h4l2.500-7 5 13 2.500-6h4" />,
  window: <><rect x="3" y="4.500" width="18" height="15" rx="2.500" /><path d="M3 9h18M8.500 9v10.500" /></>,
  clean: <><rect x="3.500" y="4.500" width="17" height="15" rx="2.200" /><path d="M3.500 9.500h17M9.500 9.500v10" /><path d="m12.200 14.700 1.800 1.800 3.300-3.600" /></>,
  model: <><rect x="8.500" y="9" width="7" height="6" rx="1.500" /><rect x="2.500" y="3.500" width="5" height="4" rx="1.200" /><rect x="16.500" y="3.500" width="5" height="4" rx="1.200" /><rect x="2.500" y="16.500" width="5" height="4" rx="1.200" /><rect x="16.500" y="16.500" width="5" height="4" rx="1.200" /><path d="m7 7.500 2 1.700M17 7.500l-2 1.700M7 16.500l2-1.700M17 16.500l-2-1.700" /></>,
  sigma: <path d="M17.500 7.500V5h-11l6 7-6 7h11v-2.500" />,
  chart: <><path d="M4 4v14a2 2 0 0 0 2 2h14" /><path d="M8.500 16v-3.500M12.500 16V8.500M16.500 16v-5.500" /></>,
  script: <><path d="M6.500 3.500h7.300L18.500 8v10.500a2 2 0 0 1-2 2h-10a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z" /><path d="m8.500 11.500 2.300 2-2.300 2M12.500 16h2.500" /></>,
};

export default function CoverIcon({ name }: { name: string }) {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal/10 text-teal-dark">
      <svg viewBox="0 0 24 24" className="h-[1.15rem] w-[1.15rem]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ART[name]}</svg>
    </span>
  );
}
