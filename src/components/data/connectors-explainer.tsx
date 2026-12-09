import { CircleDashed, Zap } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

const LIVE: { name: string; detail: ReactNode }[] = [
  {
    name: "CSV import",
    detail: (
      <>
        Daily metrics, contacts and tasks with row-level validation (
        <Link
          href={"/data?tab=import" as Route}
          className="font-medium text-accent-fg hover:underline"
        >
          Import
        </Link>
        ).
      </>
    ),
  },
  {
    name: "Ingestion API",
    detail: (
      <>
        Authenticated REST endpoint for daily metrics (
        <Link
          href={"/data?tab=api" as Route}
          className="font-medium text-accent-fg hover:underline"
        >
          API docs
        </Link>
        ).
      </>
    ),
  },
  {
    name: "Calendar feed",
    detail: "Subscribable .ics per team member with task and renewal alarms.",
  },
  {
    name: "Mail hand-off",
    detail: "Templates open in your mail client, filled from account data.",
  },
];

const SIMULATED = ["CRM", "Data warehouse", "Support desk", "Billing", "Calendar & email sync"];

/** Honest summary of what is real in the demo and what is simulated. */
export function ConnectorsExplainer() {
  return (
    <Card as="aside" aria-label="What is live in this demo" className="mb-5">
      <div className="grid gap-px overflow-hidden rounded-xl bg-line md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="bg-surface px-4 py-4 sm:px-5">
          <p className="flex items-center gap-2 font-medium text-fg text-small">
            <Zap className="size-4 text-accent-fg" aria-hidden="true" />
            Live in this demo
          </p>
          <ul className="mt-2.5 grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {LIVE.map((l) => (
              <li key={l.name} className="text-small">
                <span className="font-medium text-fg">{l.name}</span>
                <span className="block text-fg-muted">{l.detail}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-surface px-4 py-4 sm:px-5">
          <p className="flex items-center gap-2 font-medium text-fg text-small">
            <CircleDashed className="size-4 text-fg-subtle" aria-hidden="true" />
            Simulated
          </p>
          <p className="mt-2.5 text-fg-muted text-small">
            {SIMULATED.join(", ")}. Their status, sync times and record counts are realistic but no
            external system is contacted. In production each would be a scheduled job writing
            through the same repository the CSV import and API use.
          </p>
        </div>
      </div>
    </Card>
  );
}
