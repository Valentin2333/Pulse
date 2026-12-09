"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/actions/result";
import { completeTask, reopenTask, snoozeTask, updateTask } from "@/lib/actions/tasks";
import type { Task, TaskPriority } from "@/lib/types";
import { weekdayShort } from "./helpers";

const NO_IDS: ReadonlySet<string> = new Set();

interface TaskRef {
  id: string;
  title: string;
}

function firstError(results: ActionResult<Task>[]): string | null {
  for (const r of results) if (!r.ok) return r.error;
  return null;
}

function describe(tasks: TaskRef[]): string | undefined {
  if (tasks.length === 1) return tasks[0]?.title;
  return undefined;
}

/**
 * Complete / snooze / reprioritise tasks with optimistic hiding and toasts with Undo.
 * `hidden` holds ids that should disappear from the current list until the server refresh lands.
 */
export function useTaskMutations() {
  const [pending, startTransition] = useTransition();
  const [hidden, hide] = useOptimistic<ReadonlySet<string>, string[]>(
    NO_IDS,
    (state, ids) => new Set([...state, ...ids]),
  );

  const undo = (label: string, run: () => Promise<ActionResult<Task>[]>) => {
    startTransition(async () => {
      const results = await run();
      const error = firstError(results);
      if (error) toast.error("Could not undo", { description: error });
      else toast(label);
    });
  };

  const complete = (tasks: TaskRef[], options: { hide?: boolean } = {}) => {
    if (tasks.length === 0) return;
    const ids = tasks.map((t) => t.id);
    startTransition(async () => {
      if (options.hide !== false) hide(ids);
      const results = await Promise.all(ids.map((id) => completeTask(id)));
      const error = firstError(results);
      if (error) {
        toast.error(tasks.length === 1 ? "Could not complete the task" : "Some tasks failed", {
          description: error,
        });
        return;
      }
      toast.success(tasks.length === 1 ? "Task completed" : `${tasks.length} tasks completed`, {
        description: describe(tasks),
        action: {
          label: "Undo",
          onClick: () =>
            undo(tasks.length === 1 ? "Task reopened" : `${tasks.length} tasks reopened`, () =>
              Promise.all(ids.map((id) => reopenTask(id))),
            ),
        },
      });
    });
  };

  const reopen = (tasks: TaskRef[]) => {
    if (tasks.length === 0) return;
    const ids = tasks.map((t) => t.id);
    startTransition(async () => {
      hide(ids);
      const results = await Promise.all(ids.map((id) => reopenTask(id)));
      const error = firstError(results);
      if (error) toast.error("Could not reopen", { description: error });
      else toast.success(tasks.length === 1 ? "Task reopened" : `${tasks.length} tasks reopened`);
    });
  };

  const snooze = (
    tasks: (TaskRef & { snoozedUntil: string | null })[],
    until: string,
    options: { hide?: boolean } = {},
  ) => {
    if (tasks.length === 0) return;
    const ids = tasks.map((t) => t.id);
    startTransition(async () => {
      if (options.hide !== false) hide(ids);
      const results = await Promise.all(ids.map((id) => snoozeTask({ id, until })));
      const error = firstError(results);
      if (error) {
        toast.error("Could not snooze", { description: error });
        return;
      }
      toast.success(
        tasks.length === 1
          ? `Snoozed until ${weekdayShort(until)}`
          : `${tasks.length} tasks snoozed until ${weekdayShort(until)}`,
        {
          description: describe(tasks),
          action: {
            label: "Undo",
            onClick: () =>
              undo("Snooze undone", () =>
                Promise.all(
                  tasks.map((t) =>
                    updateTask({ id: t.id, patch: { snoozedUntil: t.snoozedUntil } }),
                  ),
                ),
              ),
          },
        },
      );
    });
  };

  const unsnooze = (tasks: TaskRef[]) => {
    if (tasks.length === 0) return;
    const ids = tasks.map((t) => t.id);
    startTransition(async () => {
      hide(ids);
      const results = await Promise.all(
        ids.map((id) => updateTask({ id, patch: { snoozedUntil: null } })),
      );
      const error = firstError(results);
      if (error) toast.error("Could not unsnooze", { description: error });
      else
        toast.success(tasks.length === 1 ? "Back in your list" : `${tasks.length} tasks unsnoozed`);
    });
  };

  const setPriority = (tasks: (TaskRef & { priority: TaskPriority })[], priority: TaskPriority) => {
    const changing = tasks.filter((t) => t.priority !== priority);
    if (changing.length === 0) return;
    startTransition(async () => {
      const results = await Promise.all(
        changing.map((t) => updateTask({ id: t.id, patch: { priority } })),
      );
      const error = firstError(results);
      if (error) {
        toast.error("Could not change priority", { description: error });
        return;
      }
      toast.success(
        changing.length === 1 ? "Priority updated" : `${changing.length} tasks reprioritised`,
        {
          action: {
            label: "Undo",
            onClick: () =>
              undo("Priority restored", () =>
                Promise.all(
                  changing.map((t) => updateTask({ id: t.id, patch: { priority: t.priority } })),
                ),
              ),
          },
        },
      );
    });
  };

  return { pending, hidden, complete, reopen, snooze, unsnooze, setPriority };
}
