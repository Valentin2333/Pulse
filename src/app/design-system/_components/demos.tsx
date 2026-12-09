"use client";

import { CalendarPlus, Download, Mail, MoreHorizontal, Pencil, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useOptionalShell } from "@/components/shell/shell-context";
import { Avatar } from "@/components/ui/avatar";
import { HealthBadge, PriorityBadge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Combobox } from "@/components/ui/combobox";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldGroup } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, SegmentedControl } from "@/components/ui/radio-group";
import { Select } from "@/components/ui/select";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetTrigger } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
  DataCard,
  DataCardList,
  type SortDirection,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { Tooltip } from "@/components/ui/tooltip";
import type { HealthBand } from "@/lib/analytics/types";
import { formatCurrencyCompact } from "@/lib/format";

const DEMO_PARTNERS: {
  id: string;
  name: string;
  band: HealthBand;
  score: number;
  acv: number;
  owner: string;
}[] = [
  {
    id: "a",
    name: "Harbourline Money",
    band: "red",
    score: 30,
    acv: 96_000,
    owner: "Maya Lindqvist",
  },
  {
    id: "b",
    name: "Saltmarsh Finance",
    band: "amber",
    score: 62,
    acv: 84_000,
    owner: "Tomás Okafor",
  },
  {
    id: "c",
    name: "Brightpath Bank",
    band: "amber",
    score: 64,
    acv: 360_000,
    owner: "Maya Lindqvist",
  },
  {
    id: "d",
    name: "Meridian Marketplace",
    band: "green",
    score: 79,
    acv: 300_000,
    owner: "Priya Raman",
  },
  { id: "e", name: "Sunda Wallet", band: "green", score: 81, acv: 60_000, owner: "Jonas Weber" },
];

export function ControlsDemo() {
  const [segment, setSegment] = useState<"mine" | "team">("mine");
  const [partner, setPartner] = useState<string | null>("c");
  const [notify, setNotify] = useState(true);
  return (
    <div className="grid w-full gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Field label="Title" hint="Shown in My Day and the calendar feed." required>
          <Input placeholder="e.g. Send renewal proposal" />
        </Field>
        <Field label="Search" hideLabel>
          <Input leadingIcon={<Search />} placeholder="Search partners…" />
        </Field>
        <Field label="Email" error="Enter a valid email address">
          <Input defaultValue="maya@pulse" />
        </Field>
        <Field label="Disabled">
          <Input disabled defaultValue="Read-only value" />
        </Field>
        <Field label="Notes" labelAside="Optional">
          <Textarea placeholder="Context, links, next step…" />
        </Field>
      </div>
      <div className="flex flex-col gap-4">
        <Field label="Region (native)">
          <NativeSelect defaultValue="EU">
            <option value="all">All regions</option>
            <option value="EU">EU</option>
            <option value="UK">UK</option>
            <option value="US">US</option>
          </NativeSelect>
        </Field>
        <Field label="Stage (Radix select)">
          <Select
            defaultValue="proposal"
            options={[
              { value: "discovery", label: "Discovery", description: "Understand needs and risks" },
              { value: "proposal", label: "Proposal", description: "Terms sent to the partner" },
              { value: "negotiation", label: "Negotiation" },
              { value: "verbal", label: "Verbal" },
            ]}
          />
        </Field>
        <Field label="Partner (searchable combobox)">
          <Combobox
            value={partner}
            onValueChange={setPartner}
            allowClear
            clearLabel="No account"
            options={DEMO_PARTNERS.map((p) => ({
              value: p.id,
              label: p.name,
              keywords: [p.owner],
              meta: <HealthBadge score={p.score} band={p.band} size="sm" />,
            }))}
          />
        </Field>
        <FieldGroup label="Scope">
          <SegmentedControl
            aria-label="Scope"
            value={segment}
            onValueChange={setSegment}
            options={[
              { value: "mine", label: "My book", count: 12 },
              { value: "team", label: "Team", count: 60 },
            ]}
          />
        </FieldGroup>
        <div className="flex flex-col gap-3 rounded-lg border border-line p-3.5">
          <Checkbox
            label="Show churned partners"
            description="Churned accounts have no health score."
            defaultChecked
          />
          <Checkbox label="Indeterminate" checked="indeterminate" />
          <Checkbox label="Disabled" disabled />
          <Switch
            label="Email me a daily digest"
            description="Sent at 8:00 with today’s queue."
            checked={notify}
            onCheckedChange={setNotify}
          />
        </div>
        <FieldGroup label="Reminder">
          <RadioGroup
            defaultValue="morning"
            orientation="horizontal"
            options={[
              { value: "none", label: "None" },
              { value: "morning", label: "9:00 on due date" },
              { value: "custom", label: "Custom" },
            ]}
          />
        </FieldGroup>
      </div>
    </div>
  );
}

export function ButtonsDemo() {
  const [loading, setLoading] = useState(false);
  return (
    <>
      <Button variant="primary">Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="danger" leadingIcon={<Trash2 />}>
        Delete
      </Button>
      <Button variant="link">Link button</Button>
      <Button
        variant="primary"
        loading={loading}
        onClick={() => {
          setLoading(true);
          window.setTimeout(() => setLoading(false), 1500);
        }}
      >
        {loading ? "Saving…" : "Click to load"}
      </Button>
      <Button variant="secondary" disabled>
        Disabled
      </Button>
      <Tooltip content="Download CSV">
        <IconButton aria-label="Download CSV" icon={<Download />} variant="secondary" />
      </Tooltip>
      <Tooltip content="More actions">
        <IconButton aria-label="More actions" icon={<MoreHorizontal />} />
      </Tooltip>
    </>
  );
}

export function OverlaysDemo() {
  const shell = useOptionalShell();
  return (
    <>
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="secondary">Open dialog</Button>
        </DialogTrigger>
        <DialogContent
          title="Log activity"
          description="Calls, meetings and emails land on the account timeline."
        >
          <DialogBody className="flex flex-col gap-4 pb-4">
            <Field label="Subject" required>
              <Input placeholder="QBR prep call" />
            </Field>
            <Field label="Notes">
              <Textarea placeholder="What happened, what’s next…" />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button variant="secondary">Cancel</Button>
            <Button variant="primary">Save activity</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="secondary">Open sheet</Button>
        </SheetTrigger>
        <SheetContent
          title="Harbourline Money"
          description="Quick view · side panel on ≥ md, bottom sheet on phones."
        >
          <SheetBody className="flex flex-col gap-3">
            <HealthBadge score={30} band="red" size="lg" />
            <p className="text-fg-muted text-small">
              Spend fell 46% in the last 30 days. Renewal in 40 days with one open escalation.
            </p>
          </SheetBody>
          <SheetFooter>
            <Button variant="primary" leadingIcon={<Mail />}>
              Compose email
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" trailingIcon={<MoreHorizontal />}>
            Menu
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuLabel>Task</DropdownMenuLabel>
          <DropdownMenuItem icon={<Pencil />} shortcut="E">
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem icon={<CalendarPlus />} shortcut="S">
            Snooze to tomorrow
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem icon={<Trash2 />} danger>
            Delete task
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="secondary">Popover</Button>
        </PopoverTrigger>
        <PopoverContent align="start">
          <p className="font-medium text-fg text-small">Health score</p>
          <p className="mt-1 text-fg-muted text-small">
            Sum of five weighted signals: spend trend, active cards, decline rate, escalations and
            days to renewal.
          </p>
        </PopoverContent>
      </Popover>
      <Tooltip content="Tooltips label icon buttons" shortcut="?">
        <Button variant="ghost">Hover or focus me</Button>
      </Tooltip>
      {shell ? (
        <Button variant="primary" onClick={() => shell.openNewTask()}>
          Global “New task” dialog
        </Button>
      ) : null}
    </>
  );
}

export function ToastsDemo() {
  return (
    <>
      <Button
        variant="secondary"
        onClick={() =>
          toast.success("Task added", { description: "Send renewal proposal · Brightpath Bank" })
        }
      >
        Success
      </Button>
      <Button
        variant="secondary"
        onClick={() => toast.error("Could not save the task", { description: "Please try again." })}
      >
        Error
      </Button>
      <Button variant="secondary" onClick={() => toast.warning("Reminder time is in the past")}>
        Warning
      </Button>
      <Button
        variant="secondary"
        onClick={() => toast.info("Imported 1,204 rows", { description: "3 rows were skipped." })}
      >
        Info
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast("Task completed", {
            action: { label: "Undo", onClick: () => toast("Task reopened") },
          })
        }
      >
        With action
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast.promise(new Promise((resolve) => window.setTimeout(resolve, 1400)), {
            loading: "Syncing CRM…",
            success: "CRM synced",
            error: "Sync failed",
          })
        }
      >
        Promise
      </Button>
    </>
  );
}

export function TabsDemo() {
  return (
    <Tabs defaultValue="overview" className="w-full">
      <TabsList aria-label="Account sections">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="activity" count={12}>
          Activity
        </TabsTrigger>
        <TabsTrigger value="stakeholders">Stakeholders</TabsTrigger>
        <TabsTrigger value="renewal">Renewal</TabsTrigger>
        <TabsTrigger value="tasks" count={3}>
          Tasks
        </TabsTrigger>
      </TabsList>
      <TabsContent value="overview" className="text-fg-muted text-small">
        Overview content. Arrow keys move between tabs; Tab moves into the panel.
      </TabsContent>
      <TabsContent value="activity" className="text-fg-muted text-small">
        12 activities logged.
      </TabsContent>
      <TabsContent value="stakeholders" className="text-fg-muted text-small">
        Stakeholder map.
      </TabsContent>
      <TabsContent value="renewal" className="text-fg-muted text-small">
        Renewal playbook.
      </TabsContent>
      <TabsContent value="tasks" className="text-fg-muted text-small">
        3 open tasks.
      </TabsContent>
    </Tabs>
  );
}

type SortKey = "name" | "score" | "acv";

export function TableDemo() {
  const [sort, setSort] = useState<{ key: SortKey; dir: "ascending" | "descending" }>({
    key: "score",
    dir: "ascending",
  });
  const rows = useMemo(() => {
    const sorted = [...DEMO_PARTNERS].sort((a, b) => {
      const v = sort.key === "name" ? a.name.localeCompare(b.name) : a[sort.key] - b[sort.key];
      return sort.dir === "ascending" ? v : -v;
    });
    return sorted;
  }, [sort]);
  const dirFor = (key: SortKey): SortDirection => (sort.key === key ? sort.dir : "none");
  const toggle = (key: SortKey) =>
    setSort((s) => ({
      key,
      dir: s.key === key && s.dir === "ascending" ? "descending" : "ascending",
    }));
  return (
    <div className="w-full">
      <Table aria-label="Partners (demo)" className="hidden md:block" stickyHeader={false}>
        <TableHeader>
          <tr>
            <TableHead sort={dirFor("name")} onSort={() => toggle("name")}>
              Partner
            </TableHead>
            <TableHead sort={dirFor("score")} onSort={() => toggle("score")}>
              Health
            </TableHead>
            <TableHead>Owner</TableHead>
            <TableHead numeric sort={dirFor("acv")} onSort={() => toggle("acv")}>
              ACV
            </TableHead>
            <TableHead>Priority</TableHead>
          </tr>
        </TableHeader>
        <TableBody>
          {rows.map((p) => (
            <TableRow key={p.id} interactive>
              <TableCell className="font-medium">{p.name}</TableCell>
              <TableCell>
                <HealthBadge score={p.score} band={p.band} />
              </TableCell>
              <TableCell muted>
                <span className="flex items-center gap-2">
                  <Avatar name={p.owner} size="xs" />
                  {p.owner}
                </span>
              </TableCell>
              <TableCell numeric>{formatCurrencyCompact(p.acv)}</TableCell>
              <TableCell>
                <PriorityBadge
                  priority={p.band === "red" ? "high" : p.band === "amber" ? "med" : "low"}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <DataCardList aria-label="Partners (demo)" className="md:hidden">
        {rows.map((p) => (
          <DataCard
            key={p.id}
            title={p.name}
            subtitle={p.owner}
            trailing={<HealthBadge score={p.score} band={p.band} size="sm" />}
            meta={[
              { label: "ACV", value: formatCurrencyCompact(p.acv) },
              {
                label: "Priority",
                value: <PriorityBadge priority={p.band === "red" ? "high" : "med"} />,
              },
            ]}
          />
        ))}
      </DataCardList>
    </div>
  );
}

export function MotionDemo() {
  const [key, setKey] = useState(0);
  const items = [
    "animate-fade-in",
    "animate-content-in",
    "animate-pop-in",
    "animate-sheet-in-bottom",
  ];
  return (
    <div className="flex w-full flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((cls) => (
          <div
            key={`${cls}-${key}`}
            className="flex h-20 items-center justify-center overflow-hidden rounded-lg border border-line bg-sunken"
          >
            <div
              className={`rounded-md bg-accent px-2.5 py-1 font-mono text-[11px] text-fg-on-accent shadow-md ${cls}`}
            >
              {cls.replace("animate-", "")}
            </div>
          </div>
        ))}
      </div>
      <div>
        <Button size="sm" variant="secondary" onClick={() => setKey((k) => k + 1)}>
          Replay
        </Button>
      </div>
    </div>
  );
}
