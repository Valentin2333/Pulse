"use client";

import { ArrowDownWideNarrow, ArrowUpNarrowWide, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useOptimistic, useRef, useTransition } from "react";
import { route } from "@/components/shell/nav-config";
import { Button, IconButton } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FilterBar,
  FilterBarCount,
  FilterBarSearch,
  FilterBarSpacer,
} from "@/components/ui/filter-bar";
import { Input, NativeSelect } from "@/components/ui/input";
import { bandLabel, tierLabel, typeLabel } from "@/components/ui/labels";
import {
  bandFilters,
  defaultDir,
  isFiltered,
  type PortfolioParams,
  portfolioHref,
  regionFilters,
  type SortKey,
  sortDirOf,
  sortKeys,
  sortLabel,
  tierFilters,
  typeFilters,
} from "./params";

export interface OwnerOption {
  id: string;
  name: string;
}

/** Search, filters, phone sort and the result count. Every change is a URL update. */
export function PortfolioFilterBar({
  params,
  total,
  owners,
  showOwner,
  actions,
}: {
  params: PortfolioParams;
  total: number;
  owners: OwnerOption[];
  /** Owner filter only makes sense when looking at all accounts. */
  showOwner: boolean;
  /** Right-aligned extras (CSV export). */
  actions?: ReactNode;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [current, setCurrent] = useOptimistic(params);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const navigate = (overrides: Partial<PortfolioParams>) => {
    startTransition(() => {
      setCurrent({ ...params, ...overrides });
      router.replace(route(portfolioHref(params, overrides)), { scroll: false });
    });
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

  const dir = sortDirOf(current);

  return (
    <div data-pending={pending ? "" : undefined} className="flex flex-col gap-0">
      <FilterBar aria-label="Filter partners" className="mb-3">
        <FilterBarSearch className="sm:max-w-64">
          <Input
            ref={inputRef}
            size="sm"
            type="search"
            name="q"
            aria-label="Search partners"
            placeholder="Search partners"
            defaultValue={params.q}
            autoComplete="off"
            maxLength={80}
            leadingIcon={<Search />}
            onChange={(e) => onSearch(e.target.value)}
          />
        </FilterBarSearch>
        <div className="grid w-full grid-cols-2 gap-2 sm:contents">
          <NativeSelect
            size="sm"
            aria-label="Health band"
            value={current.band}
            onChange={(e) => navigate({ band: e.target.value as PortfolioParams["band"] })}
          >
            {bandFilters.map((b) => (
              <option key={b} value={b}>
                {b === "all" ? "All health" : bandLabel[b]}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            size="sm"
            aria-label="Tier"
            value={current.tier}
            onChange={(e) => navigate({ tier: e.target.value as PortfolioParams["tier"] })}
          >
            {tierFilters.map((t) => (
              <option key={t} value={t}>
                {t === "all" ? "All tiers" : tierLabel[t]}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            size="sm"
            aria-label="Partner type"
            value={current.type}
            onChange={(e) => navigate({ type: e.target.value as PortfolioParams["type"] })}
          >
            {typeFilters.map((t) => (
              <option key={t} value={t}>
                {t === "all" ? "All types" : typeLabel[t]}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            size="sm"
            aria-label="Region"
            value={current.region}
            onChange={(e) => navigate({ region: e.target.value as PortfolioParams["region"] })}
          >
            {regionFilters.map((r) => (
              <option key={r} value={r}>
                {r === "all" ? "All regions" : r}
              </option>
            ))}
          </NativeSelect>
          {showOwner ? (
            <NativeSelect
              size="sm"
              aria-label="Owner"
              value={current.owner}
              onChange={(e) => navigate({ owner: e.target.value as PortfolioParams["owner"] })}
              className="col-span-2 sm:col-span-1"
            >
              <option value="all">All owners</option>
              {owners.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </NativeSelect>
          ) : null}
        </div>
      </FilterBar>

      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Checkbox
          label="Show churned"
          checked={current.churned === "1"}
          onCheckedChange={(checked) => navigate({ churned: checked ? "1" : "0" })}
        />
        {/* Phone sort (column headers handle sorting from md up). */}
        <div className="flex items-center gap-1.5 md:hidden">
          <NativeSelect
            size="sm"
            aria-label="Sort by"
            value={current.sort}
            onChange={(e) => {
              const sort = e.target.value as SortKey;
              navigate({ sort, dir: undefined });
            }}
          >
            {sortKeys.map((key) => (
              <option key={key} value={key}>
                Sort: {sortLabel[key]}
              </option>
            ))}
          </NativeSelect>
          <IconButton
            size="sm"
            variant="secondary"
            aria-label={`Sort ${dir === "asc" ? "ascending" : "descending"}; switch direction`}
            icon={dir === "asc" ? <ArrowUpNarrowWide /> : <ArrowDownWideNarrow />}
            onClick={() => {
              const next = dir === "asc" ? "desc" : "asc";
              navigate({ dir: next === defaultDir[current.sort] ? undefined : next });
            }}
          />
        </div>
        <FilterBarSpacer />
        <div className="ml-auto flex items-center gap-2">
          <FilterBarCount>
            {pending ? "Updating… " : null}
            <span className="font-medium text-fg-muted">{total}</span>{" "}
            {total === 1 ? "partner" : "partners"}
          </FilterBarCount>
          {isFiltered(current) ? (
            <Button
              size="sm"
              variant="ghost"
              leadingIcon={<X aria-hidden="true" />}
              onClick={() => {
                if (inputRef.current) inputRef.current.value = "";
                navigate({
                  q: "",
                  band: "all",
                  tier: "all",
                  type: "all",
                  region: "all",
                  owner: "all",
                  churned: "0",
                });
              }}
            >
              Reset
            </Button>
          ) : null}
          {actions}
        </div>
      </div>
    </div>
  );
}
