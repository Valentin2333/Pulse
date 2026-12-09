"use client";

import { BarChart3, Table2 } from "lucide-react";
import { useState } from "react";
import { SegmentedControl } from "@/components/ui/radio-group";
import type { ChartData } from "./chart-data";
import { MonthlyTable } from "./monthly-table";
import { PartnerCharts } from "./partner-charts";

/** The four trend charts with a "view as table" toggle (same data, no hover needed). */
export function TrendsSection({ data }: { data: ChartData }) {
  const [view, setView] = useState<"charts" | "table">("charts");
  return (
    <section aria-labelledby="trends-heading" className="@container flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="trends-heading" className="text-fg text-h2">
            Trends
          </h2>
          <p className="text-caption text-fg-subtle">Last 12 months, as of 30 Nov 2026</p>
        </div>
        <SegmentedControl
          aria-label="Trend view"
          size="sm"
          value={view}
          onValueChange={setView}
          options={[
            { value: "charts", label: "Charts", icon: <BarChart3 aria-hidden="true" /> },
            { value: "table", label: "Table", icon: <Table2 aria-hidden="true" /> },
          ]}
        />
      </div>
      {view === "charts" ? <PartnerCharts data={data} /> : <MonthlyTable rows={data.monthly} />}
    </section>
  );
}
