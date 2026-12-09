"use client";

import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { route } from "@/components/shell/nav-config";
import { IconButton } from "@/components/ui/button";
import {
  FilterBar,
  FilterBarCount,
  FilterBarSearch,
  FilterBarSpacer,
} from "@/components/ui/filter-bar";
import { Input, NativeSelect } from "@/components/ui/input";
import { priorityLabel, taskSourceLabel } from "@/components/ui/labels";
import { SegmentedLinks } from "@/components/ui/segmented-links";
import { taskPriorities, taskSources } from "@/lib/schemas";
import type { TaskOwnerRef } from "./helpers";
import { type ResolvedTasksParams, type TaskScope, tasksHref } from "./params";

export function TasksFilters({
  params,
  defaultScope,
  team,
  countLabel,
}: {
  params: ResolvedTasksParams;
  defaultScope: TaskScope;
  team: TaskOwnerRef[];
  countLabel: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.q);
  const lastPushed = useRef(params.q);

  const go = (overrides: Partial<ResolvedTasksParams>) => {
    const href = tasksHref(params, { page: 1, ...overrides }, { scope: defaultScope });
    startTransition(() => router.replace(route(href), { scroll: false }));
  };

  // Debounced search → URL.
  useEffect(() => {
    if (q === lastPushed.current) return;
    const timer = setTimeout(() => {
      lastPushed.current = q;
      const href = tasksHref(params, { q: q.trim(), page: 1 }, { scope: defaultScope });
      startTransition(() => router.replace(route(href), { scroll: false }));
    }, 250);
    return () => clearTimeout(timer);
  }, [q, params, defaultScope, router]);

  return (
    <FilterBar aria-label="Task filters" className="mb-3">
      <SegmentedLinks<TaskScope>
        aria-label="Task scope"
        value={params.scope}
        options={(["mine", "team"] as const).map((scope) => ({
          value: scope,
          label: scope === "mine" ? "Mine" : "Team",
          href: tasksHref(params, { scope, owner: "all", page: 1 }, { scope: defaultScope }),
        }))}
        className="shrink-0"
      />
      <FilterBarSearch>
        <Input
          type="search"
          size="sm"
          aria-label="Search tasks or accounts"
          placeholder="Search tasks or accounts…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          leadingIcon={<Search />}
          trailing={
            q ? (
              <IconButton
                aria-label="Clear search"
                size="sm"
                className="size-6 pointer-coarse:size-8"
                icon={<X />}
                onClick={() => setQ("")}
              />
            ) : undefined
          }
          data-testid="tasks-search"
        />
      </FilterBarSearch>
      <NativeSelect
        size="sm"
        aria-label="Priority"
        value={params.priority}
        onChange={(e) => go({ priority: e.target.value as ResolvedTasksParams["priority"] })}
        className="w-36"
      >
        <option value="all">All priorities</option>
        {[...taskPriorities].reverse().map((p) => (
          <option key={p} value={p}>
            {priorityLabel[p]} priority
          </option>
        ))}
      </NativeSelect>
      <NativeSelect
        size="sm"
        aria-label="Source"
        value={params.source}
        onChange={(e) => go({ source: e.target.value as ResolvedTasksParams["source"] })}
        className="w-36"
      >
        <option value="all">All sources</option>
        {taskSources.map((s) => (
          <option key={s} value={s}>
            {taskSourceLabel[s]}
          </option>
        ))}
      </NativeSelect>
      {params.scope === "team" ? (
        <NativeSelect
          size="sm"
          aria-label="Owner"
          value={params.owner}
          onChange={(e) => go({ owner: e.target.value })}
          className="w-40"
        >
          <option value="all">Everyone</option>
          {team.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </NativeSelect>
      ) : null}
      <NativeSelect
        size="sm"
        aria-label="Sort by"
        value={params.sort}
        onChange={(e) => go({ sort: e.target.value === "priority" ? "priority" : "due" })}
        className="w-40"
      >
        <option value="due">
          {params.view === "done" ? "Recently completed" : "Sort: due date"}
        </option>
        <option value="priority">Sort: priority</option>
      </NativeSelect>
      <FilterBarSpacer />
      <FilterBarCount className={pending ? "opacity-60" : undefined}>{countLabel}</FilterBarCount>
    </FilterBar>
  );
}
