"use client";

import { FileSpreadsheet, UploadCloud, X } from "lucide-react";
import { type DragEvent, useId, useRef, useState } from "react";
import { z } from "zod";
import { Button, IconButton } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { formatBytes } from "./download";

/** Same limit as the server action. */
export const MAX_CSV_BYTES = 2_000_000;

export const CsvFileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "The file has no name")
    .max(255, "The file name is too long (255 characters max)")
    .refine((n) => /\.csv$/i.test(n), "Choose a .csv file (comma-separated values)"),
  size: z
    .number()
    .int()
    .positive("The file is empty")
    .max(MAX_CSV_BYTES, `The file is larger than ${formatBytes(MAX_CSV_BYTES)}`),
});

export interface LoadedFile {
  name: string;
  size: number;
  text: string;
}

/**
 * Drag-and-drop zone plus a keyboard-operable "browse" button for one .csv file (≤ 2 MB).
 * The file is validated with zod and read as text in the browser.
 */
export function FileDropzone({
  file,
  onFile,
  onClear,
  disabled = false,
}: {
  file: LoadedFile | null;
  onFile: (file: LoadedFile) => void;
  onClear: () => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const hintId = useId();
  const errorId = useId();

  const accept = async (picked: File | undefined) => {
    setError(null);
    if (picked === undefined) return;
    const checked = CsvFileSchema.safeParse({ name: picked.name, size: picked.size });
    if (!checked.success) {
      setError(checked.error.issues[0]?.message ?? "This file can't be imported");
      return;
    }
    setReading(true);
    try {
      const text = await picked.text();
      onFile({ name: checked.data.name, size: checked.data.size, text });
    } catch {
      setError("Could not read the file. Check that it isn't open in another program.");
    } finally {
      setReading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (disabled) return;
    if (e.dataTransfer.files.length > 1) {
      setError("Drop one file at a time");
      return;
    }
    void accept(e.dataTransfer.files[0]);
  };

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept=".csv,text/csv"
      className="sr-only"
      tabIndex={-1}
      aria-hidden="true"
      onChange={(e) => void accept(e.target.files?.[0])}
    />
  );

  if (file !== null) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3.5 shadow-xs sm:p-4">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-positive-line bg-positive-soft text-positive-fg"
          aria-hidden="true"
        >
          <FileSpreadsheet className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-fg">{file.name}</p>
          <p className="text-caption text-fg-subtle">
            {formatBytes(file.size)} · {countLines(file.text)} lines · ready to validate
          </p>
        </div>
        {input}
        <Button
          size="sm"
          variant="ghost"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="max-sm:hidden"
        >
          Replace
        </Button>
        <IconButton
          aria-label={`Remove ${file.name}`}
          icon={<X />}
          size="sm"
          onClick={() => {
            setError(null);
            onClear();
          }}
          disabled={disabled}
        />
      </div>
    );
  }

  return (
    <div>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: drop target only; the button inside is the keyboard path. */}
      <div
        onDragEnter={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => {
          if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
          setDragging(false);
        }}
        onDrop={onDrop}
        className={cn(
          "relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors duration-150 sm:py-12",
          dragging
            ? "border-accent bg-accent-soft"
            : error
              ? "border-critical-line bg-critical-soft/40"
              : "border-line-strong bg-surface/60 hover:border-gray-8",
        )}
      >
        <span
          className={cn(
            "flex size-11 items-center justify-center rounded-xl border bg-surface shadow-xs",
            dragging ? "border-accent-line text-accent-fg" : "border-line text-fg-subtle",
          )}
          aria-hidden="true"
        >
          <UploadCloud className="size-5" />
        </span>
        <div>
          <p className="font-medium text-fg">
            {dragging ? "Drop the file to upload" : "Drag a CSV file here"}
          </p>
          <p id={hintId} className="mt-1 text-fg-subtle text-small">
            One .csv file, up to {formatBytes(MAX_CSV_BYTES)}. It is read in your browser and
            validated before anything is saved.
          </p>
        </div>
        {input}
        <Button
          variant="secondary"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          loading={reading}
          aria-describedby={error ? `${hintId} ${errorId}` : hintId}
        >
          {reading ? "Reading file…" : "Choose file"}
        </Button>
      </div>
      <div aria-live="polite">
        {error ? (
          <p
            id={errorId}
            className="mt-2 flex items-center gap-1.5 text-critical-fg text-small"
            role="alert"
          >
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function countLines(text: string): number {
  const trimmed = text.replace(/(\r?\n)+$/, "");
  return trimmed === "" ? 0 : trimmed.split(/\r?\n/).length;
}
