"use client";

import { ArrowDownNarrowWide, ArrowUpNarrowWide, Loader2, Search, X } from "lucide-react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useOptimistic, useRef, useTransition } from "react";
import { bandLabel, typeLabel } from "@/components/ui/labels";
import {
  bandFilters,
  defaultDir,
  isFiltered,
  type PortfolioParams,
  portfolioHref,
  regionFilters,
  type SortKey,
  sortKeys,
  sortLabel,
  typeFilters,
} from "./params";

const selectClass =
  "h-9 w-full appearance-none rounded-lg border border-line bg-surface pr-8 pl-3 text-sm text-fg shadow-card transition-colors hover:border-line-strong focus-visible:border-ring";

function SelectField({
  label,
  value,
  onChange,
  children,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="font-medium text-fg-subtle text-xs">{label}</span>
      <span className="relative">
        <select value={value} onChange={(e) => onChange(e.target.value)} className={selectClass}>
          {children}
        </select>
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          className="-translate-y-1/2 pointer-events-none absolute top-1/2 right-2.5 size-3.5 text-fg-subtle"
        >
          <path
            d="m4 6 4 4 4-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </label>
  );
}

export function FilterBar({ params, total }: { params: PortfolioParams; total: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Tick the box immediately; the URL (and server render) catches up inside the transition.
  const [showChurned, setShowChurned] = useOptimistic(params.churned === "1");
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const navigate = (overrides: Partial<PortfolioParams>) => {
    const href = portfolioHref(params, overrides) as Route;
    startTransition(() => router.replace(href, { scroll: false }));
  };

  // Keep the uncontrolled search box in sync when the URL changes elsewhere (e.g. "Reset").
  useEffect(() => {
    const input = inputRef.current;
    if (input && document.activeElement !== input && input.value !== params.q) {
      input.value = params.q;
    }
  }, [params.q]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const onSearch = (value: string) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => navigate({ q: value.trim().slice(0, 80) }), 250);
  };

  const filtered = isFiltered(params);

  return (
    <search
      aria-label="Filter partners"
      data-pending={pending ? "" : undefined}
      className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-3 shadow-card sm:p-4"
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))] xl:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <label className="col-span-2 flex min-w-0 flex-col gap-1 md:col-span-1">
          <span className="font-medium text-fg-subtle text-xs">Search</span>
          <span className="relative">
            <Search
              className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-fg-subtle"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="search"
              name="q"
              defaultValue={params.q}
              placeholder="Partner name"
              autoComplete="off"
              maxLength={80}
              onChange={(e) => onSearch(e.target.value)}
              className="h-9 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-fg text-sm shadow-card transition-colors placeholder:text-fg-subtle hover:border-line-strong focus-visible:border-ring"
            />
          </span>
        </label>
        <SelectField
          label="Health"
          value={params.band}
          onChange={(v) => navigate({ band: v as PortfolioParams["band"] })}
        >
          {bandFilters.map((b) => (
            <option key={b} value={b}>
              {b === "all" ? "All bands" : bandLabel[b]}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Type"
          value={params.type}
          onChange={(v) => navigate({ type: v as PortfolioParams["type"] })}
        >
          {typeFilters.map((t) => (
            <option key={t} value={t}>
              {t === "all" ? "All types" : typeLabel[t]}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Region"
          value={params.region}
          onChange={(v) => navigate({ region: v as PortfolioParams["region"] })}
          className="col-span-2 sm:col-span-1"
        >
          {regionFilters.map((r) => (
            <option key={r} value={r}>
              {r === "all" ? "All regions" : r}
            </option>
          ))}
        </SelectField>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-line border-t pt-3">
        {/* Sort control for the card list / narrow table (column headers handle it on wide screens). */}
        <div className="flex items-center gap-1.5 xl:hidden">
          <label htmlFor="sort-select" className="font-medium text-fg-subtle text-xs">
            Sort
          </label>
          <div className="relative">
            <select
              id="sort-select"
              value={params.sort}
              onChange={(e) => {
                const sort = e.target.value as SortKey;
                navigate({ sort, dir: defaultDir[sort] });
              }}
              className="h-8 appearance-none rounded-md border border-line bg-surface pr-7 pl-2.5 text-fg text-sm transition-colors hover:border-line-strong"
            >
              {sortKeys.map((key) => (
                <option key={key} value={key}>
                  {sortLabel[key]}
                </option>
              ))}
            </select>
            <svg
              viewBox="0 0 16 16"
              aria-hidden="true"
              className="-translate-y-1/2 pointer-events-none absolute top-1/2 right-2 size-3.5 text-fg-subtle"
            >
              <path
                d="m4 6 4 4 4-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <button
            type="button"
            onClick={() => navigate({ dir: params.dir === "asc" ? "desc" : "asc" })}
            aria-label={`Sort direction: ${params.dir === "asc" ? "ascending" : "descending"}. Toggle`}
            className="inline-flex size-8 items-center justify-center rounded-md border border-line bg-surface text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
          >
            {params.dir === "asc" ? (
              <ArrowUpNarrowWide className="size-4" aria-hidden="true" />
            ) : (
              <ArrowDownNarrowWide className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <label className="inline-flex cursor-pointer select-none items-center gap-2 text-fg-muted text-sm">
          <input
            type="checkbox"
            checked={showChurned}
            onChange={(e) => {
              const checked = e.target.checked;
              startTransition(() => {
                setShowChurned(checked);
                router.replace(portfolioHref(params, { churned: checked ? "1" : "0" }) as Route, {
                  scroll: false,
                });
              });
            }}
            className="size-4 rounded border-line-strong accent-[var(--accent)]"
          />
          Show churned
        </label>

        <div className="ml-auto flex items-center gap-3">
          {pending ? (
            <Loader2 className="size-4 animate-spin text-fg-subtle" aria-label="Updating" />
          ) : null}
          <p className="text-fg-subtle text-xs" aria-live="polite">
            <span className="tabular font-medium text-fg-muted">{total}</span>{" "}
            {total === 1 ? "partner" : "partners"}
          </p>
          {filtered ? (
            <button
              type="button"
              onClick={() => {
                if (inputRef.current) inputRef.current.value = "";
                navigate({ q: "", band: "all", type: "all", region: "all", churned: "0" });
              }}
              className="inline-flex h-7 items-center gap-1 rounded-md px-2 font-medium text-accent-fg text-xs transition-colors hover:bg-accent-soft"
            >
              <X className="size-3.5" aria-hidden="true" />
              Reset filters
            </button>
          ) : null}
        </div>
      </div>
    </search>
  );
}
