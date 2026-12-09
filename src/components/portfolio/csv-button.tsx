"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { toCsv } from "@/lib/domain/csv";

/** Neutralises spreadsheet formula injection (cells starting with = + - @). */
function safeCell(value: string): string {
  return /^[=+\-@]/.test(value) && Number.isNaN(Number(value)) ? `'${value}` : value;
}

/** Downloads the given rows (header first) as a CSV file, entirely client-side. */
export function CsvButton({
  rows,
  filename,
  label = "Export CSV",
  className,
}: {
  rows: string[][];
  filename: string;
  label?: string;
  className?: string;
}) {
  const count = Math.max(0, rows.length - 1);
  return (
    <Button
      size="sm"
      variant="secondary"
      leadingIcon={<Download aria-hidden="true" />}
      disabled={count === 0}
      className={className}
      onClick={() => {
        const csv = toCsv(rows.map((r) => r.map(safeCell)));
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.append(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        toast.success(`Exported ${count} ${count === 1 ? "row" : "rows"}`, {
          description: filename,
        });
      }}
    >
      {label}
    </Button>
  );
}
