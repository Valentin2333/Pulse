"use client";

import {
  Check,
  CheckCircle2,
  Circle,
  CircleAlert,
  CircleDashed,
  CircleDot,
  ListPlus,
  ShieldCheck,
  ThumbsDown,
  Trophy,
} from "lucide-react";
import { type FormEvent, useOptimistic, useState, useTransition } from "react";
import { Badge, SeverityBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { RelativeDate } from "@/components/ui/date-text";
import { Delta } from "@/components/ui/delta";
import { Field, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { forecastLabel, stageLabel } from "@/components/ui/labels";
import { Progress } from "@/components/ui/progress";
import { SegmentedControl } from "@/components/ui/radio-group";
import { toast } from "@/components/ui/toast";
import { updateRenewal } from "@/lib/actions/renewals";
import { completeTask, createPlaybookTask } from "@/lib/actions/tasks";
import { AS_OF, daysBetween } from "@/lib/as-of";
import type { PlaybookProgress, PlaybookStepState } from "@/lib/domain/types";
import { formatCurrency, formatCurrencyCompact, formatDate } from "@/lib/format";
import { forecastCategories } from "@/lib/schemas";
import type { ForecastCategory, Renewal, RenewalPatch, RenewalStage, Severity } from "@/lib/types";
import { useAccount } from "./account-context";

export interface RiskFactor {
  severity: Severity;
  text: string;
}

const OPEN_STAGES: RenewalStage[] = [
  "not_started",
  "discovery",
  "proposal",
  "negotiation",
  "verbal",
];

const STEP_STATE: Record<
  PlaybookStepState,
  { label: string; tone: "positive" | "info" | "critical" | "neutral" }
> = {
  done: { label: "Done", tone: "positive" },
  open: { label: "In progress", tone: "info" },
  overdue: { label: "Overdue", tone: "critical" },
  upcoming: { label: "Upcoming", tone: "neutral" },
  not_needed: { label: "Not needed", tone: "neutral" },
};

const STEP_ICON: Record<PlaybookStepState, typeof Circle> = {
  done: CheckCircle2,
  open: CircleDot,
  overdue: CircleAlert,
  upcoming: Circle,
  not_needed: CircleDashed,
};

const STEP_ICON_CLASS: Record<PlaybookStepState, string> = {
  done: "text-positive",
  open: "text-info",
  overdue: "text-critical",
  upcoming: "text-fg-subtle",
  not_needed: "text-fg-disabled",
};

function useRenewalUpdate(renewal: Renewal) {
  const [optimistic, apply] = useOptimistic(renewal, (state, patch: RenewalPatch) => ({
    ...state,
    ...patch,
  }));
  const [pending, startTransition] = useTransition();
  const update = (patch: RenewalPatch, message: string) =>
    new Promise<boolean>((resolve) => {
      startTransition(async () => {
        apply(patch);
        const result = await updateRenewal({ id: renewal.id, patch });
        if (!result.ok) {
          toast.error(result.error);
          resolve(false);
          return;
        }
        toast.success(message);
        resolve(true);
      });
    });
  return { renewal: optimistic, update, pending };
}

function StageStepper({
  stage,
  onChange,
  disabled,
}: {
  stage: RenewalStage;
  onChange: (stage: RenewalStage) => void;
  disabled: boolean;
}) {
  const closed = stage === "closed_won" || stage === "closed_lost";
  const index = closed ? OPEN_STAGES.length : OPEN_STAGES.indexOf(stage);
  return (
    <div className="flex flex-col gap-3">
      <ol className="grid grid-cols-1 gap-1.5 sm:grid-cols-5" aria-label="Renewal stage">
        {OPEN_STAGES.map((s, i) => {
          const current = s === stage;
          const done = i < index;
          return (
            <li key={s}>
              <button
                type="button"
                disabled={disabled}
                aria-current={current ? "step" : undefined}
                onClick={() => (current ? undefined : onChange(s))}
                data-testid={`stage-${s}`}
                className={cn(
                  "focus-ring group flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-small transition-colors sm:flex-col sm:items-start sm:gap-1.5",
                  current
                    ? "border-accent bg-accent-soft text-accent-fg"
                    : done
                      ? "border-line bg-surface text-fg hover:bg-hover"
                      : "border-line border-dashed bg-surface text-fg-muted hover:border-line-strong hover:bg-hover",
                  disabled && "cursor-not-allowed opacity-60",
                )}
              >
                <span className="flex items-center gap-2 sm:w-full">
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full font-semibold text-micro",
                      current
                        ? "bg-accent text-fg-on-accent"
                        : done
                          ? "bg-positive text-white"
                          : "bg-gray-4 text-fg-muted dark:bg-gray-5",
                    )}
                    aria-hidden="true"
                  >
                    {done ? <Check className="size-3" /> : i + 1}
                  </span>
                  <span
                    className="hidden h-0.5 flex-1 rounded-full bg-current opacity-20 sm:block"
                    aria-hidden="true"
                  />
                </span>
                <span className="font-medium">
                  {stageLabel[s]}
                  {current || done ? (
                    <span className="sr-only">{current ? " (current stage)" : " (completed)"}</span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-caption text-fg-subtle">Outcome:</span>
        <Button
          size="sm"
          variant={stage === "closed_won" ? "primary" : "secondary"}
          leadingIcon={<Trophy aria-hidden="true" />}
          aria-pressed={stage === "closed_won"}
          disabled={disabled}
          onClick={() => stage !== "closed_won" && onChange("closed_won")}
        >
          Closed won
        </Button>
        <Button
          size="sm"
          variant={stage === "closed_lost" ? "danger" : "secondary"}
          leadingIcon={<ThumbsDown aria-hidden="true" />}
          aria-pressed={stage === "closed_lost"}
          disabled={disabled}
          onClick={() => stage !== "closed_lost" && onChange("closed_lost")}
        >
          Closed lost
        </Button>
      </div>
    </div>
  );
}

function CommercialsForm({
  renewal,
  onSave,
  disabled,
}: {
  renewal: Renewal;
  onSave: (patch: RenewalPatch, message: string) => Promise<boolean>;
  disabled: boolean;
}) {
  const [proposed, setProposed] = useState(
    renewal.proposedAcv === null ? "" : String(renewal.proposedAcv),
  );
  const [nextStep, setNextStep] = useState(renewal.nextStep ?? "");
  const [error, setError] = useState<string | null>(null);
  const parsed = proposed.trim() === "" ? null : Number(proposed.replace(/[,$\s]/g, ""));
  const valid = parsed === null || (Number.isFinite(parsed) && parsed >= 0);
  const uplift =
    parsed !== null && valid && renewal.currentAcv > 0
      ? (parsed - renewal.currentAcv) / renewal.currentAcv
      : null;
  const changed =
    (valid ? parsed : NaN) !== renewal.proposedAcv ||
    (nextStep.trim() || null) !== renewal.nextStep;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!valid) {
      setError("Enter a whole dollar amount, e.g. 120000.");
      return;
    }
    if (nextStep.length > 300) {
      setError("Next step must be at most 300 characters.");
      return;
    }
    setError(null);
    await onSave({ proposedAcv: parsed, nextStep }, "Renewal updated");
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex flex-col gap-4"
      data-testid="renewal-commercials"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="font-medium text-fg text-small">Current ACV</p>
          <p className="tabular mt-1.5 flex h-9 items-center font-semibold text-fg text-h2">
            {formatCurrency(renewal.currentAcv)}
          </p>
        </div>
        <Field
          label="Proposed ACV"
          error={error && !valid ? error : null}
          hint={
            uplift !== null ? (
              <span className="inline-flex items-center gap-1">
                <Delta value={uplift} size="xs" /> vs current ({formatCurrencyCompact(parsed ?? 0)})
              </span>
            ) : (
              "Leave empty until a proposal exists."
            )
          }
        >
          <Input
            value={proposed}
            onChange={(e) => setProposed(e.target.value)}
            inputMode="numeric"
            placeholder="e.g. 120000"
            leadingIcon={<span className="font-medium text-small">$</span>}
            disabled={disabled}
          />
        </Field>
      </div>
      <Field
        label="Next step"
        error={error && valid ? error : null}
        labelAside={`${nextStep.length}/300`}
      >
        <Input
          value={nextStep}
          onChange={(e) => setNextStep(e.target.value)}
          maxLength={300}
          placeholder="e.g. Proposal walkthrough with CFO on 12 Dec"
          disabled={disabled}
        />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" variant="primary" disabled={!changed || disabled}>
          Save changes
        </Button>
      </div>
    </form>
  );
}

function PlaybookRow({
  item,
  taskTitle,
  taskOpen,
  disabled,
}: {
  item: PlaybookProgress;
  taskTitle: string | null;
  taskOpen: boolean;
  disabled: boolean;
}) {
  const { data } = useAccount();
  const [pending, startTransition] = useTransition();
  const [localState, setLocalState] = useState<"created" | "completed" | null>(null);
  const state: PlaybookStepState =
    localState === "completed" ? "done" : localState === "created" ? "open" : item.state;
  const Icon = STEP_ICON[state];
  const meta = STEP_STATE[state];

  const create = () =>
    startTransition(async () => {
      const result = await createPlaybookTask({
        partnerId: data.partnerId,
        stepKey: item.step.key,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setLocalState("created");
      toast.success("Playbook task created", { description: result.data.title });
    });

  const complete = () =>
    startTransition(async () => {
      if (item.taskId === null) return;
      const result = await completeTask(item.taskId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setLocalState("completed");
      toast.success(`${item.step.key} done`, { description: item.step.title });
    });

  return (
    <li
      className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:gap-4"
      data-testid="playbook-step"
      data-state={state}
    >
      <div className="flex min-w-0 flex-1 gap-3">
        <Icon className={cn("mt-0.5 size-5 shrink-0", STEP_ICON_CLASS[state])} aria-hidden="true" />
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="tabular font-semibold text-caption text-fg-subtle">
              {item.step.key}
            </span>
            <span
              className={cn(
                "font-medium text-body",
                state === "not_needed" ? "text-fg-subtle" : "text-fg",
              )}
            >
              {item.step.title}
            </span>
            <Badge tone={meta.tone} size="sm">
              {meta.label}
            </Badge>
          </p>
          <p className="mt-1 text-pretty text-fg-muted text-small">{item.step.description}</p>
          <p className="mt-1 text-caption text-fg-subtle">
            Due {formatDate(item.dueDate)}
            {state === "done" ||
            state === "not_needed" ||
            Math.abs(daysBetween(AS_OF, item.dueDate)) > 30 ? null : (
              <>
                {" · "}
                <RelativeDate value={item.dueDate} highlightOverdue={state === "overdue"} />
              </>
            )}
            {taskTitle ? <> · Task: {taskTitle}</> : null}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 pl-8 sm:pl-0">
        {state === "done" || state === "not_needed" ? null : item.taskId !== null &&
          taskOpen &&
          localState === null ? (
          <Button
            size="sm"
            leadingIcon={<Check aria-hidden="true" />}
            onClick={complete}
            loading={pending}
            disabled={disabled}
          >
            Complete
          </Button>
        ) : item.taskId === null && localState === null ? (
          <Button
            size="sm"
            variant={state === "overdue" ? "primary" : "secondary"}
            leadingIcon={<ListPlus aria-hidden="true" />}
            onClick={create}
            loading={pending}
            disabled={disabled}
          >
            Create task
          </Button>
        ) : null}
      </div>
    </li>
  );
}

export function RenewalTab({
  renewal: initial,
  playbook,
  taskTitles,
  openTaskIds,
  risks,
  churned,
}: {
  renewal: Renewal;
  playbook: PlaybookProgress[];
  /** Task id → title, for linked playbook tasks. */
  taskTitles: Record<string, string>;
  openTaskIds: string[];
  risks: RiskFactor[];
  churned: boolean;
}) {
  const { renewal, update, pending } = useRenewalUpdate(initial);
  const done = playbook.filter((p) => p.state === "done").length;
  const needed = playbook.filter((p) => p.state !== "not_needed").length;
  const readOnly = churned;

  return (
    <div className="flex flex-col gap-4 md:gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-4 md:gap-6">
        <Card aria-labelledby="stage-heading">
          <CardHeader
            id="stage-heading"
            title="Pipeline stage"
            description={
              readOnly
                ? "The account has churned; the renewal is closed."
                : `Renews ${formatDate(renewal.renewalDate)}. Click a stage to move the renewal.`
            }
            action={pending ? <span className="text-caption text-fg-subtle">Saving…</span> : null}
          />
          <div className="flex flex-col gap-5 px-4 pt-4 pb-5 sm:px-5">
            <StageStepper
              stage={renewal.stage}
              disabled={readOnly}
              onChange={(stage) => update({ stage }, `Moved to ${stageLabel[stage]}`)}
            />
            <FieldGroup
              label="Forecast"
              hint="Commit counts 100%, best case 50%, at risk and omitted 0% in the team forecast."
            >
              <div className="scrollbar-none overflow-x-auto">
                <SegmentedControl<ForecastCategory>
                  aria-label="Forecast category"
                  value={renewal.forecast}
                  onValueChange={(forecast) =>
                    update({ forecast }, `Forecast set to ${forecastLabel[forecast]}`)
                  }
                  options={forecastCategories.map((f) => ({
                    value: f,
                    label: forecastLabel[f],
                    disabled: readOnly,
                  }))}
                />
              </div>
            </FieldGroup>
          </div>
        </Card>

        <Card aria-labelledby="commercials-heading">
          <CardHeader id="commercials-heading" title="Commercials & next step" />
          <div className="px-4 pt-4 pb-5 sm:px-5">
            <CommercialsForm renewal={renewal} onSave={update} disabled={readOnly} />
          </div>
        </Card>

        <Card aria-labelledby="playbook-heading" data-testid="renewal-playbook">
          <CardHeader
            id="playbook-heading"
            title="Renewal playbook"
            description="T-120 → T-14 milestones. Each step is tracked as a task."
            action={
              needed > 0 ? (
                <span className="tabular text-caption text-fg-muted">
                  {done}/{needed} done
                </span>
              ) : null
            }
          />
          <div className="px-4 pt-3 pb-5 sm:px-5">
            {needed > 0 ? (
              <Progress
                value={done}
                max={needed}
                tone="positive"
                aria-label="Playbook progress"
                valueText={`${done} of ${needed} steps done`}
                className="mb-4"
              />
            ) : null}
            <ol className="flex flex-col divide-y divide-line">
              {playbook.map((p) => (
                <PlaybookRow
                  key={p.step.key}
                  item={p}
                  taskTitle={p.taskId ? (taskTitles[p.taskId] ?? null) : null}
                  taskOpen={p.taskId !== null && openTaskIds.includes(p.taskId)}
                  disabled={readOnly}
                />
              ))}
            </ol>
          </div>
        </Card>
      </div>

      <aside
        className="flex min-w-0 flex-col gap-4 md:gap-6 lg:sticky lg:top-20"
        aria-label="Renewal risk"
      >
        <Card aria-labelledby="risk-heading" data-testid="renewal-risks">
          <CardHeader
            id="risk-heading"
            title="Risk factors"
            description="What could stop this renewal"
            action={
              risks.length > 0 ? (
                <Badge tone="critical" className="tabular">
                  {risks.length}
                </Badge>
              ) : null
            }
          />
          <div className="px-4 pt-3 pb-4 sm:px-5">
            {risks.length === 0 ? (
              <p className="flex items-center gap-2 rounded-lg bg-positive-soft px-3 py-2.5 text-positive-fg text-small">
                <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                No open risk factors.
              </p>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {risks.map((r) => (
                  <li key={r.text} className="flex flex-col items-start gap-1">
                    <SeverityBadge severity={r.severity} />
                    <p className="text-pretty text-fg text-small">{r.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </aside>
    </div>
  );
}
