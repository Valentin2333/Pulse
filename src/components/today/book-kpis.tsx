import { BriefcaseBusiness } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { formatCurrencyCompact } from "@/lib/format";
import type { BookKpis } from "./data";

function Kpi({
  label,
  value,
  hint,
  href,
  tone,
  testId,
}: {
  label: string;
  value: string;
  hint: string;
  href: string;
  tone?: "critical";
  testId: string;
}) {
  return (
    <Link
      href={href as Route}
      data-testid={testId}
      className="focus-ring group flex min-w-0 flex-col rounded-lg px-3 py-2.5 transition-colors hover:bg-hover"
    >
      <span className="truncate text-caption text-fg-subtle">{label}</span>
      <span
        className={cn(
          "tabular mt-0.5 font-semibold text-[1.25rem] leading-7 tracking-tight",
          tone === "critical" ? "text-critical-fg" : "text-fg",
        )}
      >
        {value}
      </span>
      <span className="truncate text-caption text-fg-subtle group-hover:text-fg-muted">{hint}</span>
    </Link>
  );
}

export function BookKpiCard({ book, isLead }: { book: BookKpis; isLead: boolean }) {
  return (
    <Card aria-labelledby="book-heading" data-testid="book-kpis">
      <CardHeader
        id="book-heading"
        title={isLead ? "Team book" : "My book"}
        icon={<BriefcaseBusiness />}
        description={isLead ? "All live accounts" : "Accounts you own"}
      />
      <div className="grid grid-cols-2 gap-1 p-2 pt-2 sm:px-3 sm:pb-3">
        <Kpi
          testId="kpi-accounts"
          label="Accounts"
          value={String(book.accounts)}
          hint="View portfolio"
          href="/partners"
        />
        <Kpi
          testId="kpi-acv"
          label="Book ACV"
          value={formatCurrencyCompact(book.bookAcv)}
          hint="Annual contract value"
          href="/partners?sort=acv&dir=desc"
        />
        <Kpi
          testId="kpi-at-risk"
          label="At-risk ACV"
          value={formatCurrencyCompact(book.atRiskAcv)}
          hint={`${book.atRiskAccounts} ${book.atRiskAccounts === 1 ? "account" : "accounts"}`}
          href="/partners?band=red"
          tone={book.atRiskAcv > 0 ? "critical" : undefined}
        />
        <Kpi
          testId="kpi-renewals"
          label="Renewals · 90 days"
          value={String(book.renewals90d)}
          hint={`${formatCurrencyCompact(book.renewals90dAcv)} up for renewal`}
          href="/renewals"
        />
      </div>
    </Card>
  );
}
