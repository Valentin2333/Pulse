import type { Alert } from "@/lib/analytics/types";
import {
  formatCurrencyCompact,
  formatDate,
  formatDayCount,
  formatNumber,
  formatPercent,
  formatSignedPercent,
} from "@/lib/format";

function num(evidence: Alert["evidence"], key: string): number | null {
  const v = evidence[key];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function str(evidence: Alert["evidence"], key: string): string | null {
  const v = evidence[key];
  return typeof v === "string" ? v : null;
}

/** Short, human chips for the numbers behind an alert (rule-specific). */
export function evidenceChips(alert: Alert): string[] {
  const e = alert.evidence;
  const chips: (string | null)[] = [];
  switch (alert.rule) {
    case "SPEND_DROP": {
      const last = num(e, "last30");
      const prev = num(e, "previous30");
      const change = num(e, "change");
      chips.push(
        last === null ? null : `Last 30d ${formatCurrencyCompact(last)}`,
        prev === null ? null : `Prev. 30d ${formatCurrencyCompact(prev)}`,
        change === null ? null : `${formatSignedPercent(change, 0)} spend`,
      );
      break;
    }
    case "DECLINE_RATE": {
      const rate = num(e, "declineRate30d");
      const tx = num(e, "transactions30d");
      const threshold = num(e, "threshold");
      chips.push(
        rate === null ? null : `Declines ${formatPercent(rate)}`,
        tx === null ? null : `${formatNumber(tx)} txns · 30d`,
        threshold === null ? null : `Limit ${formatPercent(threshold)}`,
      );
      break;
    }
    case "RENEWAL_WITH_ESCALATIONS": {
      const days = num(e, "daysToRenewal");
      const open = num(e, "openEscalations");
      const high = num(e, "openHighSeverity");
      chips.push(
        days === null ? null : `Renews in ${formatDayCount(days)}`,
        open === null ? null : `${open} open ${open === 1 ? "escalation" : "escalations"}`,
        high === null || high === 0 ? null : `${high} high severity`,
      );
      break;
    }
    case "NO_RECENT_CONTACT": {
      const last = str(e, "lastContact");
      const days = num(e, "daysSinceContact");
      const threshold = num(e, "threshold");
      chips.push(
        last === null || last === "never" ? "Never contacted" : `Last contact ${formatDate(last)}`,
        days === null ? null : `${formatDayCount(days)} ago`,
        threshold === null ? null : `Limit ${formatDayCount(threshold)}`,
      );
      break;
    }
  }
  return chips.filter((c): c is string => c !== null);
}
