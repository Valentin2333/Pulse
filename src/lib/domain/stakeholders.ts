import { daysBetween } from "@/lib/as-of";
import type { Contact, ContactRole, Severity, Tier } from "@/lib/types";
import { CONTACT_ROLE_LABEL, type StakeholderGap } from "./types";

/** A contact counts as "reached" if contacted within this many days. */
export const REACHED_DAYS = 90;
/** A champion not contacted for longer than this is "cold". */
export const CHAMPION_COLD_DAYS = 60;

const SEVERITY_RANK: Record<Severity, number> = { high: 0, med: 1, low: 2 };
const KEY_ROLES = new Set<ContactRole>(["champion", "decision_maker", "exec_sponsor"]);

function daysSinceContact(contact: Contact, today: string): number | null {
  return contact.lastContactedAt === null ? null : daysBetween(contact.lastContactedAt, today);
}

/**
 * Relationship coverage gaps: no exec sponsor (high for strategic accounts), no champion,
 * single-threaded (≤ 1 contact reached in 90 days), negative sentiment, champion not reached in 60 days.
 * Sorted high → low severity.
 */
export function stakeholderGaps(contacts: Contact[], today: string, tier: Tier): StakeholderGap[] {
  const gaps: StakeholderGap[] = [];
  const byTier = (strategic: Severity, core: Severity, scale: Severity): Severity =>
    tier === "strategic" ? strategic : tier === "core" ? core : scale;

  if (!contacts.some((c) => c.role === "exec_sponsor")) {
    gaps.push({
      kind: "no_exec_sponsor",
      severity: byTier("high", "med", "low"),
      message: "No executive sponsor mapped. Ask your champion for an exec-level introduction.",
      contactId: null,
    });
  }

  const champions = contacts.filter((c) => c.role === "champion");
  if (champions.length === 0) {
    gaps.push({
      kind: "no_champion",
      severity: byTier("high", "med", "med"),
      message:
        "No champion identified. Find who benefits most from the programme and invest there.",
      contactId: null,
    });
  } else {
    const warm = champions.some((c) => {
      const days = daysSinceContact(c, today);
      return days !== null && days <= CHAMPION_COLD_DAYS;
    });
    if (!warm) {
      // Flag the champion contacted most recently: the easiest one to re-engage.
      const champion = [...champions].sort((a, b) =>
        (b.lastContactedAt ?? "").localeCompare(a.lastContactedAt ?? ""),
      )[0];
      if (champion !== undefined) {
        const days = daysSinceContact(champion, today);
        gaps.push({
          kind: "champion_cold",
          severity: "med",
          message:
            days === null
              ? `Champion ${champion.name} has never been contacted.`
              : `Champion ${champion.name} was last contacted ${days} days ago (limit ${CHAMPION_COLD_DAYS}).`,
          contactId: champion.id,
        });
      }
    }
  }

  const reached = contacts.filter((c) => {
    const days = daysSinceContact(c, today);
    return days !== null && days <= REACHED_DAYS;
  });
  if (reached.length <= 1) {
    gaps.push({
      kind: "single_threaded",
      severity: byTier("high", "med", "low"),
      message:
        reached.length === 0
          ? `No contacts reached in the last ${REACHED_DAYS} days.`
          : `Single-threaded: only ${reached[0]?.name ?? "one contact"} was reached in the last ${REACHED_DAYS} days.`,
      contactId: reached[0]?.id ?? null,
    });
  }

  for (const c of contacts) {
    if (c.sentiment !== "negative") continue;
    gaps.push({
      kind: "negative_sentiment",
      severity: KEY_ROLES.has(c.role) ? "high" : "med",
      message: `${c.name} (${CONTACT_ROLE_LABEL[c.role]}) is negative. Understand the concern and agree a plan.`,
      contactId: c.id,
    });
  }

  return gaps
    .map((g, i) => ({ g, i }))
    .sort((a, b) => SEVERITY_RANK[a.g.severity] - SEVERITY_RANK[b.g.severity] || a.i - b.i)
    .map(({ g }) => g);
}
