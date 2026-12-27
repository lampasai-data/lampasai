import type { AdminCounts, UserSegment } from "./adminData";

// "cleanup" is a working list for the Users page, not an alert.
export type AlertCode = "gumroad_pending" | "gumroad_errors" | Exclude<UserSegment, "cleanup">;
export type AlertPriority = "urgent" | "important" | "info";

export interface AdminAlert {
  code: AlertCode;
  priority: AlertPriority;
  count: number;
  to: string;
  // Set for alerts that open the Users page pre-filtered on a segment.
  segment?: UserSegment;
}

const USER_ALERTS: [Exclude<UserSegment, "cleanup">, AlertPriority][] = [
  ["expiring_soon", "important"],
  ["paid_inactive", "important"],
  ["recently_expired", "info"],
  ["hot_leads", "info"],
  ["refunded", "info"],
  ["dormant_signups", "info"],
];

export function alertsFrom(counts: AdminCounts): AdminAlert[] {
  const alerts: AdminAlert[] = [
    { code: "gumroad_pending", priority: "urgent", count: counts.gumroad_pending, to: "/admin/gumroad" },
    { code: "gumroad_errors", priority: "urgent", count: counts.gumroad_errors, to: "/admin/gumroad" },
    ...USER_ALERTS.map(
      ([segment, priority]): AdminAlert => ({ code: segment, priority, count: counts.segments[segment] ?? 0, to: "/admin/utilisateurs", segment })
    ),
  ];
  return alerts.filter((a) => a.count > 0);
}

// Alerts that deserve a badge in the menu: things to act on, not "for info".
export const actionableCount = (alerts: AdminAlert[]) =>
  alerts.filter((a) => a.priority !== "info").reduce((sum, a) => sum + a.count, 0);
