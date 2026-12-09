import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckSquare,
  CircleDollarSign,
  CreditCard,
  Inbox,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Search,
  ShieldAlert,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import { Avatar, AvatarStack } from "@/components/ui/avatar";
import {
  Badge,
  CountBadge,
  HealthBadge,
  HealthBandBadge,
  PartnerHealthBadge,
  PriorityBadge,
  RiskBadge,
  SeverityBadge,
  StatusBadge,
  toneFillClass,
} from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Card, CardFooter, CardHeader, CardSection } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { DateText, RelativeDate } from "@/components/ui/date-text";
import { Delta } from "@/components/ui/delta";
import { EmptyState } from "@/components/ui/empty-state";
import {
  FilterBar,
  FilterBarCount,
  FilterBarSearch,
  FilterBarSpacer,
} from "@/components/ui/filter-bar";
import { Input, NativeSelect } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Breadcrumbs, PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { Meter, Progress } from "@/components/ui/progress";
import { SectionHeader } from "@/components/ui/section-header";
import { Separator } from "@/components/ui/separator";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { StatGrid, StatTile } from "@/components/ui/stat-tile";
import { LinkTabs } from "@/components/ui/tabs";
import { Timeline, TimelineItem } from "@/components/ui/timeline";
import {
  ButtonsDemo,
  ControlsDemo,
  MotionDemo,
  OverlaysDemo,
  TableDemo,
  TabsDemo,
  ToastsDemo,
} from "./_components/demos";
import { DocBlock, DocSection, DoDont, Specimen, Swatch } from "./_components/doc";
import {
  ACCENT_TOKENS,
  ANIMATIONS,
  BORDER_TOKENS,
  CHART_CHROME,
  MOTION,
  RADII,
  SERIES,
  SHADOWS,
  SPACING,
  STATUS_TOKENS,
  SURFACE_TOKENS,
  TEXT_TOKENS,
  TYPE_SCALE,
} from "./_components/tokens";

export const metadata: Metadata = {
  title: "Design system",
  description: "Pulse design tokens, components and patterns.",
};

const TOC = [
  { id: "principles", label: "Principles" },
  { id: "colour", label: "Colour" },
  { id: "typography", label: "Typography" },
  { id: "layout", label: "Space, radius, elevation" },
  { id: "motion", label: "Motion" },
  { id: "buttons", label: "Buttons" },
  { id: "forms", label: "Forms" },
  { id: "status", label: "Badges & avatars" },
  { id: "data", label: "Data display" },
  { id: "tables", label: "Tables" },
  { id: "navigation", label: "Navigation" },
  { id: "overlays", label: "Overlays & toasts" },
  { id: "feedback", label: "Feedback" },
  { id: "patterns", label: "Patterns" },
  { id: "shell", label: "App shell" },
  { id: "a11y", label: "Accessibility" },
];

const TONES = ["positive", "warning", "critical", "info", "neutral", "accent"] as const;

export default function DesignSystemPage() {
  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_11rem] xl:gap-12">
      <div className="min-w-0">
        <PageHeader
          breadcrumbs={[{ label: "Workspace" }, { label: "Design system" }]}
          title="Pulse design system"
          description="One token set, accessible primitives and a handful of patterns. Pages compose these — no one-off styling. Everything here is live: toggle the theme to check both modes."
          eyebrow={
            <>
              <Badge tone="accent">v2</Badge>
              <Badge tone="neutral">Geist · Tailwind 4 · Radix</Badge>
            </>
          }
        />

        <nav
          aria-label="On this page"
          className="scrollbar-none -mx-4 mb-8 flex gap-1.5 overflow-x-auto px-4 xl:hidden"
        >
          {TOC.map((t) => (
            <a
              key={t.id}
              href={`#${t.id}`}
              className="focus-ring shrink-0 rounded-full border border-line bg-surface px-3 py-1 text-fg-muted text-small transition-colors hover:border-line-strong hover:text-fg"
            >
              {t.label}
            </a>
          ))}
        </nav>

        <div className="flex flex-col gap-6">
          {/* ---------------------------------------------------------------- Principles */}
          <DocSection
            id="principles"
            title="Principles"
            description="Pulse is a daily tool for account managers. It should feel calm at 9:00 and fast at 17:55."
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                [
                  "Calm by default",
                  "Neutral surfaces; colour is reserved for meaning (status) and one accent for action.",
                ],
                [
                  "Dense, not cramped",
                  "14px body, 4px rhythm, hairline borders. Tables over cards when there is data to compare.",
                ],
                [
                  "Never colour alone",
                  "Status always pairs colour with a label, icon or shape. Every pair is AA in both themes.",
                ],
                [
                  "Keyboard-first",
                  "⌘K for everything, visible focus, logical tab order, 40px touch targets on phones.",
                ],
              ].map(([title, body]) => (
                <Card key={title} as="div" padded variant="flat">
                  <p className="text-fg text-h3">{title}</p>
                  <p className="mt-1 text-fg-muted text-small">{body}</p>
                </Card>
              ))}
            </div>
          </DocSection>

          {/* ---------------------------------------------------------------- Colour */}
          <DocSection
            id="colour"
            title="Colour"
            description="Semantic tokens over a 12-step neutral scale. Components only use semantic names; each is redefined under .dark. Values: light · dark."
          >
            <DocBlock
              title="Surfaces"
              description="Four elevation layers plus a sunken well. Hover / active are translucent washes so they work on any layer."
            >
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {SURFACE_TOKENS.map((t) => (
                  <Swatch key={t.name} cssVar={t.name} {...t} />
                ))}
              </div>
            </DocBlock>
            <DocBlock title="Text" description="Contrast ratios measured on surface.">
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {TEXT_TOKENS.map((t) => (
                  <Swatch key={t.name} cssVar={t.name} {...t} />
                ))}
              </div>
            </DocBlock>
            <DocBlock title="Borders">
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {BORDER_TOKENS.map((t) => (
                  <Swatch key={t.name} cssVar={t.name} {...t} />
                ))}
              </div>
            </DocBlock>
            <DocBlock
              title="Accent"
              description="A single blue. One primary action per view; links use accent-fg."
            >
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {ACCENT_TOKENS.map((t) => (
                  <Swatch key={t.name} cssVar={t.name} {...t} />
                ))}
              </div>
            </DocBlock>
            <DocBlock
              title="Status"
              description="Each tone has a base colour (dots, bars), solid (fills behind white text, e.g. the solid Badge: bg-positive-solid, at least 4.5:1 in both themes; warning fills take dark text), fg (text), soft (tinted background) and line (border): e.g. bg-critical-soft text-critical-fg border-critical-line. Status colours are never reused for chart series."
            >
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                {STATUS_TOKENS.map((s) => (
                  <div
                    key={s.tone}
                    className="overflow-hidden rounded-lg border border-line bg-surface"
                  >
                    <div
                      className="flex h-16 items-end justify-between border-b px-3 pb-2"
                      style={{
                        background: `var(--${s.tone}-soft)`,
                        borderColor: `var(--${s.tone}-line)`,
                        color: `var(--${s.tone}-fg)`,
                      }}
                    >
                      <span className="font-semibold text-small capitalize">{s.tone}</span>
                      <span
                        className="size-2.5 rounded-full"
                        style={{ background: `var(--${s.tone})` }}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="px-3 py-2 font-mono text-[11px] text-fg-subtle">
                      <p>
                        base {s.solid[0]} · {s.solid[1]}
                      </p>
                      <p className="flex items-center gap-1.5">
                        solid {s.fill[0]} · {s.fill[1]}
                        <span
                          className={cn(
                            "rounded-sm px-1 font-sans font-semibold text-[10px]",
                            toneFillClass[s.tone],
                          )}
                        >
                          Aa
                        </span>
                      </p>
                      <p>
                        fg {s.fg[0]} · {s.fg[1]}
                      </p>
                      <p className="mt-1 font-sans text-caption text-fg-muted">{s.meaning}</p>
                    </div>
                  </div>
                ))}
              </div>
            </DocBlock>
            <DocBlock
              title="Neutral scale"
              description="gray-1 … gray-12 (bg-gray-4 etc.). Mostly consumed through semantic tokens; use directly only for tracks and decorative fills."
            >
              <div className="grid grid-cols-6 overflow-hidden rounded-lg border border-line sm:grid-cols-12">
                {Array.from({ length: 12 }, (_, i) => `gray-${i + 1}`).map((g, i) => (
                  <div
                    key={g}
                    className="flex h-16 flex-col justify-end p-1.5"
                    style={{ background: `var(--${g})` }}
                  >
                    <span
                      className={
                        i < 7
                          ? "font-mono text-[10px] text-gray-11"
                          : "font-mono text-[10px] text-gray-1"
                      }
                    >
                      {i + 1}
                    </span>
                  </div>
                ))}
              </div>
            </DocBlock>
            <DocBlock
              title="Chart palette"
              description="Eight categorical slots in a fixed, validated order (CVD-safe adjacent pairs in both modes; dark steps selected separately). Assign by entity, never by rank; a ninth series folds into “Other”. Scatter-like charts: max three slots. Slots 2–5 are below 3:1 on light — ship direct labels or a table view."
            >
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
                {SERIES.map((s) => (
                  <div
                    key={s.slot}
                    className="overflow-hidden rounded-lg border border-line bg-surface"
                  >
                    <div
                      className="h-12"
                      style={{ background: `var(--series-${s.slot})` }}
                      aria-hidden="true"
                    />
                    <div className="px-2.5 py-2">
                      <p className="font-medium font-mono text-[12px] text-fg">series-{s.slot}</p>
                      <p className="text-caption text-fg-subtle">{s.hue}</p>
                      <p className="font-mono text-[10.5px] text-fg-subtle">
                        {s.light} · {s.dark}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {CHART_CHROME.map((t) => (
                  <Swatch key={t.name} cssVar={t.name} {...t} />
                ))}
              </div>
            </DocBlock>
          </DocSection>

          {/* ---------------------------------------------------------------- Typography */}
          <DocSection
            id="typography"
            title="Typography"
            description="Geist for UI, Geist Mono for code and IDs. Size utilities carry line-height, tracking and weight. Tables and aligned columns use tabular figures (.tabular); hero numbers keep proportional figures."
          >
            <Card as="div">
              {TYPE_SCALE.map((t, i) => (
                <div
                  key={t.token}
                  className={`grid gap-1 px-4 py-3.5 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-baseline sm:gap-6 sm:px-5 ${i > 0 ? "border-line-subtle border-t" : ""}`}
                >
                  <div>
                    <p className="font-mono text-[12px] text-fg">{t.token}</p>
                    <p className="text-caption text-fg-subtle">{t.spec}</p>
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`truncate text-fg ${t.token} ${t.token === "text-micro" ? "uppercase" : ""}`}
                    >
                      {t.sample}
                    </p>
                    <p className="text-caption text-fg-subtle">{t.usage}</p>
                  </div>
                </div>
              ))}
            </Card>
            <div className="grid gap-3 sm:grid-cols-2">
              <Specimen label="Numerals">
                <div className="flex flex-col gap-1">
                  <p className="text-caption text-fg-subtle">Proportional (hero)</p>
                  <p className="font-semibold text-[1.625rem] text-fg tracking-tight">$1,118,904</p>
                </div>
                <div className="flex flex-col gap-1">
                  <p className="text-caption text-fg-subtle">Tabular (.tabular)</p>
                  <p className="tabular text-fg">
                    $1,118,904
                    <br />$ 811,111
                  </p>
                </div>
              </Specimen>
              <Specimen label="Mono & eyebrow">
                <code className="rounded-sm bg-sunken px-1.5 py-0.5 font-mono text-[12.5px] text-fg">
                  INGEST_API_KEY
                </code>
                <span className="eyebrow">Accounts</span>
                <span className="text-fg-muted text-small">
                  Negative numbers use a true minus: <span className="tabular text-fg">−12.0%</span>
                </span>
              </Specimen>
            </div>
          </DocSection>

          {/* ---------------------------------------------------------------- Layout */}
          <DocSection
            id="layout"
            title="Space, radius, elevation"
            description="4px base rhythm (Tailwind spacing). Cards pad 16 → 20px; sections are 32–40px apart; related controls 8px; label → control 6px."
          >
            <DocBlock title="Spacing">
              <Card as="div" padded className="flex flex-col gap-2">
                {SPACING.map((n) => (
                  <div key={n} className="flex items-center gap-3">
                    <span className="w-14 shrink-0 font-mono text-[12px] text-fg-subtle">
                      {n * 4}px
                    </span>
                    <span
                      className="h-2.5 rounded-xs bg-accent/70"
                      style={{ width: `${n * 4}px` }}
                      aria-hidden="true"
                    />
                    <span className="font-mono text-[11px] text-fg-subtle">
                      p-{n} / gap-{n}
                    </span>
                  </div>
                ))}
              </Card>
            </DocBlock>
            <DocBlock
              title="Radius"
              description="Nested radii shrink: a 12px card holds 8px controls."
            >
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                {RADII.map((r) => (
                  <div key={r.token} className="flex flex-col gap-2">
                    <div
                      className={`h-16 border border-line-strong bg-surface ${r.token}`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-mono text-[12px] text-fg">{r.token}</p>
                      <p className="text-caption text-fg-subtle">
                        {r.value} · {r.usage}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </DocBlock>
            <DocBlock
              title="Elevation"
              description="Shadows are tuned per theme: soft and diffuse on light; in dark, deeper shadows plus a 1px top highlight, because shadows barely read on near-black."
            >
              <div className="grid grid-cols-2 gap-4 rounded-xl bg-sunken p-5 sm:grid-cols-4">
                {SHADOWS.map((s) => (
                  <div
                    key={s.token}
                    className={`flex h-24 flex-col justify-end rounded-xl bg-surface p-3 ${s.token}`}
                  >
                    <p className="font-mono text-[12px] text-fg">{s.token}</p>
                    <p className="text-caption text-fg-subtle">{s.usage}</p>
                  </div>
                ))}
              </div>
            </DocBlock>
          </DocSection>

          {/* ---------------------------------------------------------------- Motion */}
          <DocSection
            id="motion"
            title="Motion"
            description="Quick and quiet: things enter with a decelerating curve and leave faster than they came. prefers-reduced-motion collapses every animation and transition to ~0ms."
          >
            <Card as="div">
              {MOTION.map((m, i) => (
                <div
                  key={m.token}
                  className={`grid gap-1 px-4 py-2.5 sm:grid-cols-[12rem_14rem_minmax(0,1fr)] sm:gap-4 sm:px-5 ${i > 0 ? "border-line-subtle border-t" : ""}`}
                >
                  <span className="font-mono text-[12px] text-fg">{m.token}</span>
                  <span className="font-mono text-[12px] text-fg-muted">{m.value}</span>
                  <span className="text-fg-subtle text-small">{m.usage}</span>
                </div>
              ))}
            </Card>
            <DocBlock
              title="Enter / exit animations"
              description={`Keyed off Radix data-state: ${ANIMATIONS.join(", ")}.`}
            >
              <Specimen>
                <MotionDemo />
              </Specimen>
            </DocBlock>
          </DocSection>

          {/* ---------------------------------------------------------------- Buttons */}
          <DocSection
            id="buttons"
            title="Buttons"
            description="Button: primary / secondary / ghost / danger / link; sm (32px) and md (36px), both 40px on touch. IconButton requires aria-label. Use asChild to render a Next <Link> as a button."
          >
            <Specimen label="Variants & states">
              <ButtonsDemo />
            </Specimen>
            <Specimen label="Sizes">
              <Button size="sm" variant="primary" leadingIcon={<Plus />}>
                New task
              </Button>
              <Button size="md" variant="primary" leadingIcon={<Plus />}>
                New task
              </Button>
              <Button size="lg" variant="primary" leadingIcon={<Plus />}>
                New task
              </Button>
              <Button size="sm" variant="secondary" trailingIcon={<ArrowRight />}>
                View all
              </Button>
            </Specimen>
            <DocBlock
              title="Usage"
              code={`import { Button, IconButton, buttonClass } from "@/components/ui/button";

<Button variant="primary" loading={pending} leadingIcon={<Plus />}>Add task</Button>
<IconButton aria-label="Snooze" icon={<AlarmClock />} />
<Button asChild variant="secondary"><Link href="/tasks">All tasks</Link></Button>`}
            >
              <DoDont
                dos={[
                  "One primary button per view or dialog; put it last (right) in button rows.",
                  "Label with a verb + object: “Add task”, “Log activity”.",
                  "Use loading for async actions instead of disabling without feedback.",
                ]}
                donts={[
                  "Don’t use danger for anything that isn’t destructive.",
                  "Don’t use icon-only buttons without a tooltip and aria-label.",
                  "Don’t style links as primary buttons inside sentences — use the link variant.",
                ]}
              />
            </DocBlock>
          </DocSection>

          {/* ---------------------------------------------------------------- Forms */}
          <DocSection
            id="forms"
            title="Forms"
            description="Field wires label, hint and error to its control (htmlFor, aria-describedby, aria-invalid) automatically. FieldGroup does the same for groups (segmented, radios). Native select on simple filters; Radix Select when options need detail; Combobox when the list is long."
          >
            <Specimen>
              <ControlsDemo />
            </Specimen>
            <DocBlock
              title="Usage"
              code={`<Field label="Title" required error={errors.title}>
  <Input value={title} onChange={…} />
</Field>
<FieldGroup label="Priority"><SegmentedControl aria-label="Priority" … /></FieldGroup>`}
            >
              <DoDont
                dos={[
                  "Validate with the same zod schema on the client and the server; show errors inline under the field.",
                  "Keep labels visible; use hint for format help.",
                  "Default sensible values (due date = today in demo time).",
                ]}
                donts={[
                  "Don’t use placeholder text as the label.",
                  "Don’t rely on a toast as the only error message for a form.",
                  "Don’t disable the submit button to signal invalid input — let people submit and show what’s wrong.",
                ]}
              />
            </DocBlock>
          </DocSection>

          {/* ---------------------------------------------------------------- Badges */}
          <DocSection
            id="status"
            title="Badges & avatars"
            description="Badges carry status with colour + text (+ dot or icon). Domain badges keep the v1 semantics: Healthy / Watch / At risk, Churned / Paused."
          >
            <Specimen label="Tones (soft · outline · solid · dot)">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-2">
                  {TONES.map((t) => (
                    <Badge key={t} tone={t} dot>
                      {t}
                    </Badge>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {TONES.map((t) => (
                    <Badge key={t} tone={t} variant="outline">
                      {t}
                    </Badge>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {TONES.map((t) => (
                    <Badge key={t} tone={t} variant="solid">
                      {t}
                    </Badge>
                  ))}
                  <CountBadge count={3} />
                  <CountBadge count={5} tone="critical" />
                  <CountBadge count={120} tone="accent" />
                </div>
              </div>
            </Specimen>
            <Specimen label="Domain badges">
              <HealthBadge score={82} band="green" />
              <HealthBadge score={62} band="amber" />
              <HealthBadge score={30} band="red" />
              <HealthBadge score={30} band="red" size="lg" />
              <HealthBandBadge band="amber" />
              <PartnerHealthBadge status="churned" score={0} band="red" />
              <Separator orientation="vertical" className="h-5" />
              <RiskBadge risk="low" />
              <RiskBadge risk="medium" />
              <RiskBadge risk="high" />
              <Separator orientation="vertical" className="h-5" />
              <SeverityBadge severity="high" />
              <SeverityBadge severity="med" />
              <SeverityBadge severity="low" />
              <Separator orientation="vertical" className="h-5" />
              <StatusBadge status="onboarding" />
              <StatusBadge status="live" />
              <StatusBadge status="paused" />
              <StatusBadge status="churned" />
              <Separator orientation="vertical" className="h-5" />
              <PriorityBadge priority="high" />
              <PriorityBadge priority="med" />
              <PriorityBadge priority="low" />
            </Specimen>
            <Specimen label="Avatars (deterministic colour from the name)">
              {(["xs", "sm", "md", "lg", "xl"] as const).map((s) => (
                <Avatar key={s} name="Maya Lindqvist" size={s} />
              ))}
              <Separator orientation="vertical" className="h-8" />
              {["Tomás Okafor", "Priya Raman", "Jonas Weber", "Elena Petrova", "Sam Adeyemi"].map(
                (n) => (
                  <Avatar key={n} name={n} decorative={false} />
                ),
              )}
              <Separator orientation="vertical" className="h-8" />
              <AvatarStack
                names={[
                  "Maya Lindqvist",
                  "Tomás Okafor",
                  "Priya Raman",
                  "Jonas Weber",
                  "Elena Petrova",
                  "Sam Adeyemi",
                ]}
                max={4}
              />
            </Specimen>
          </DocSection>

          {/* ---------------------------------------------------------------- Data display */}
          <DocSection
            id="data"
            title="Data display"
            description="Cards hold one idea. StatTile for KPIs (label, value, Delta, context). Progress / Meter for bounded values. Timeline for activity."
          >
            <StatGrid>
              <StatTile
                label="Card spend · 30d"
                value="$63.9M"
                icon={<CreditCard />}
                delta={<Delta value={-0.004} label="vs previous 30 days" />}
                hint="vs prev. 30d"
              />
              <StatTile
                label="Active cards"
                value="124.3K"
                icon={<Users />}
                delta={<Delta value={0.048} />}
                hint="30d avg"
              />
              <StatTile
                label="Renewing this quarter"
                value="$2.4M"
                unit="ACV"
                icon={<CalendarClock />}
                delta={<Delta value={3} format="number" />}
                hint="accounts vs Q3"
              />
              <StatTile
                label="Needs attention"
                value="7"
                unit="/ 60"
                icon={<ShieldAlert />}
                footer={
                  <Progress
                    value={7}
                    max={60}
                    tone="critical"
                    aria-label="Accounts needing attention"
                  />
                }
              />
            </StatGrid>
            <div className="grid gap-4 lg:grid-cols-2">
              <Card aria-labelledby="ds-card-1">
                <CardHeader
                  id="ds-card-1"
                  title="Renewal playbook"
                  description="Brightpath Bank · renews 10 Apr 2027"
                  icon={<CalendarClock />}
                  action={
                    <Button size="sm" variant="ghost">
                      Open
                    </Button>
                  }
                />
                <CardSection className="flex flex-col gap-4">
                  <Meter
                    label="Playbook progress"
                    value={3}
                    max={5}
                    display="3 of 5 steps"
                    tone="accent"
                  />
                  <Meter
                    label="Decline rate score"
                    value={19}
                    max={20}
                    display="19 / 20"
                    tone="positive"
                  />
                  <Meter
                    label="Spend trend score"
                    value={4}
                    max={30}
                    display="4 / 30"
                    tone="critical"
                    hint="Spend fell 46% vs previous 30 days"
                  />
                </CardSection>
                <CardFooter>
                  <span>
                    Updated <RelativeDate value="2026-11-28" />
                  </span>
                  <Button size="sm" variant="link" trailingIcon={<ArrowRight />}>
                    View renewal
                  </Button>
                </CardFooter>
              </Card>
              <Card aria-labelledby="ds-card-2">
                <CardHeader id="ds-card-2" title="Activity" description="Newest first" divider />
                <CardSection>
                  <Timeline aria-label="Recent activity">
                    <TimelineItem
                      icon={<Phone />}
                      tone="info"
                      title="Call with Elena Petrova"
                      meta={<DateText value="2026-11-30T09:20:00Z" format="relative" />}
                    >
                      Walked through the decline-rate fix; engineering ships Thursday.
                    </TimelineItem>
                    <TimelineItem
                      icon={<Mail />}
                      tone="accent"
                      title="Email · Renewal kickoff"
                      meta={<DateText value="2026-11-26" format="relative" />}
                    >
                      Sent the renewal timeline and proposed QBR dates.
                    </TimelineItem>
                    <TimelineItem
                      icon={<ShieldAlert />}
                      tone="critical"
                      title="Escalation opened"
                      meta={<DateText value="2026-10-20" format="short" />}
                    />
                    <TimelineItem
                      icon={<MessageSquare />}
                      title="Internal note"
                      meta={<DateText value="2026-10-12" format="short" />}
                    >
                      Champion moving teams in January — find a second contact.
                    </TimelineItem>
                  </Timeline>
                </CardSection>
              </Card>
            </div>
            <Specimen label="Delta & dates">
              <Delta value={0.123} />
              <Delta value={-0.087} />
              <Delta value={0} />
              <Delta value={0.04} upIsGood={false} />
              <Delta value={-6} format="points" />
              <Delta value={1250} format="number" size="xs" />
              <Separator orientation="vertical" className="h-5" />
              <span className="text-small">
                <DateText value="2027-01-09" />
              </span>
              <span className="text-small">
                <DateText value="2026-12-03" format="relative" />
              </span>
              <span className="text-small">
                <RelativeDate value="2026-11-27" due highlightOverdue />
              </span>
              <span className="text-small">
                <RelativeDate value="2026-11-30" due />
              </span>
              <span className="text-small">
                <DateText value="2026-11-30T09:00:00Z" format="datetime" />
              </span>
            </Specimen>
          </DocSection>

          {/* ---------------------------------------------------------------- Tables */}
          <DocSection
            id="tables"
            title="Tables"
            description="Sortable headers are buttons (or links for URL sorting) and set aria-sort. Numbers right-aligned with tabular figures. Headers stick below the top bar on desktop. On phones the same data becomes a DataCardList — resize to see it."
          >
            <TableDemo />
            <DocBlock
              title="Usage"
              code={`<Table aria-label="Partners" className="hidden md:block">
  <TableHeader><tr>
    <TableHead sort={dir("name")} sortHref={hrefFor("name")}>Partner</TableHead>
    <TableHead numeric>ACV</TableHead>
  </tr></TableHeader>
  <TableBody>
    <TableRow interactive>
      <TableCell><RowLink href={\`/partners/\${id}\`}>{name}</RowLink></TableCell>
      <TableCell numeric>{formatCurrencyCompact(acv)}</TableCell>
    </TableRow>
  </TableBody>
</Table>
<DataCardList className="md:hidden">…<DataCard title href meta trailing /></DataCardList>`}
            >
              <span />
            </DocBlock>
          </DocSection>

          {/* ---------------------------------------------------------------- Navigation */}
          <DocSection
            id="navigation"
            title="Navigation"
            description="Tabs (Radix, in-page state) and LinkTabs (URL-driven: each tab is a link with aria-current, shareable and back-button friendly). Breadcrumbs on detail pages; simple Pagination for long lists."
          >
            <Specimen label="Tabs">
              <TabsDemo />
            </Specimen>
            <Specimen label="LinkTabs (URL)">
              <LinkTabs
                aria-label="Task views"
                active="today"
                className="w-full"
                items={[
                  {
                    value: "overdue",
                    label: "Overdue",
                    href: "/design-system?tab=overdue#navigation",
                    count: 4,
                  },
                  {
                    value: "today",
                    label: "Today",
                    href: "/design-system?tab=today#navigation",
                    count: 6,
                  },
                  {
                    value: "upcoming",
                    label: "Upcoming",
                    href: "/design-system?tab=upcoming#navigation",
                  },
                  { value: "done", label: "Done", href: "/design-system?tab=done#navigation" },
                ]}
              />
            </Specimen>
            <Specimen label="Breadcrumbs · Pagination · Kbd" className="flex-col items-stretch">
              <Breadcrumbs
                items={[{ label: "Partners", href: "/partners" }, { label: "Harbourline Money" }]}
                className="mb-0"
              />
              <Pagination
                page={2}
                pageSize={25}
                total={60}
                itemLabel="partners"
                hrefFor={(p) => `/design-system?page=${p}#navigation`}
              />
              <p className="flex items-center gap-1.5 text-fg-muted text-small">
                Open the command palette with <Kbd>⌘</Kbd>
                <Kbd>K</Kbd> or <Kbd>Ctrl</Kbd>
                <Kbd>K</Kbd>; <Kbd>C</Kbd> creates a task; <Kbd>[</Kbd> collapses the sidebar.
              </p>
            </Specimen>
          </DocSection>

          {/* ---------------------------------------------------------------- Overlays */}
          <DocSection
            id="overlays"
            title="Overlays & toasts"
            description="Dialog is a centred modal on ≥ sm and a bottom sheet on phones. Sheet slides from the right (auto: bottom sheet on phones). All trap focus, close on Esc and return focus to the trigger."
          >
            <Specimen label="Dialog · Sheet · Menu · Popover · Tooltip">
              <OverlaysDemo />
            </Specimen>
            <Specimen label="Toasts">
              <ToastsDemo />
            </Specimen>
            <DoDont
              dos={[
                "Use a toast to confirm something that happened (“Task added”), with Undo where possible.",
                "Use a Sheet for quick views and edits that keep the page context.",
                "Give every dialog a title; description is announced too.",
              ]}
              donts={[
                "Don’t stack dialogs; close one before opening the next.",
                "Don’t put essential information only in a tooltip.",
                "Don’t toast errors that belong next to a field.",
              ]}
            />
          </DocSection>

          {/* ---------------------------------------------------------------- Feedback */}
          <DocSection
            id="feedback"
            title="Feedback"
            description="Callouts for inline messages, EmptyState for no-data, Skeleton for loading."
          >
            <div className="grid gap-3 lg:grid-cols-2">
              <Callout tone="info" title="Fixture mode">
                Writes are kept in memory on this server instance and reset on redeploy.
              </Callout>
              <Callout
                tone="warning"
                title="Renewal in 40 days"
                action={
                  <Button size="sm" variant="secondary">
                    Start playbook
                  </Button>
                }
              >
                No proposal sent yet.
              </Callout>
              <Callout tone="critical" title="Import failed">
                12 rows were rejected. Download the error report to fix them.
              </Callout>
              <Callout tone="positive">All 1,204 rows imported.</Callout>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <EmptyState
                icon={<CheckSquare />}
                title="Nothing due today"
                description="Enjoy the quiet, or get ahead on next week’s renewals."
                action={
                  <>
                    <Button variant="secondary" size="sm">
                      View upcoming
                    </Button>
                    <Button variant="primary" size="sm" leadingIcon={<Plus />}>
                      New task
                    </Button>
                  </>
                }
              />
              <EmptyState
                icon={<Search />}
                title="No partners match"
                description="Try a different name or clear the filters."
                action={
                  <Button size="sm" variant="secondary">
                    Clear filters
                  </Button>
                }
              />
            </div>
            <Specimen label="Skeleton">
              <div className="flex w-full items-center gap-4">
                <Skeleton className="size-10 rounded-full" />
                <SkeletonText lines={2} className="flex-1" />
                <Skeleton className="h-5 w-20" />
              </div>
            </Specimen>
          </DocSection>

          {/* ---------------------------------------------------------------- Patterns */}
          <DocSection
            id="patterns"
            title="Patterns"
            description="How the pieces combine on real pages."
          >
            <DocBlock
              title="Page header + KPI row"
              description="PageHeader renders the page’s only h1 (this demo sets titleAs “p” so the style guide keeps a single h1). Actions go right on desktop and wrap under on phones."
            >
              <div className="rounded-xl border border-line border-dashed p-4 sm:p-6">
                <PageHeader
                  titleAs="p"
                  className="mb-5 md:mb-6"
                  breadcrumbs={[{ label: "Accounts" }, { label: "Partners" }]}
                  title="Partners"
                  description="Health, spend and renewals across your book. Scores are recomputed from daily card metrics."
                  actions={
                    <>
                      <Button variant="secondary" leadingIcon={<Inbox />}>
                        Export
                      </Button>
                      <Button variant="primary" leadingIcon={<Plus />}>
                        New task
                      </Button>
                    </>
                  }
                />
                <StatGrid columns={3}>
                  <StatTile
                    label="Book ACV"
                    value="$4.8M"
                    icon={<CircleDollarSign />}
                    delta={<Delta value={0.06} />}
                    hint="YoY"
                  />
                  <StatTile label="Accounts" value="12" icon={<Building2 />} hint="2 onboarding" />
                  <StatTile
                    label="At risk"
                    value="3"
                    icon={<ShieldAlert />}
                    delta={<Delta value={1} format="number" upIsGood={false} />}
                    hint="since last week"
                  />
                </StatGrid>
              </div>
            </DocBlock>
            <DocBlock
              title="Section + filter bar"
              description="One row of filters above the list; count on the right, announced politely."
            >
              <div className="rounded-xl border border-line border-dashed p-4 sm:p-6">
                <SectionHeader
                  title="Partners"
                  count={12}
                  actions={
                    <Button size="sm" variant="ghost">
                      Columns
                    </Button>
                  }
                />
                <FilterBar>
                  <FilterBarSearch>
                    <Input
                      size="sm"
                      leadingIcon={<Search />}
                      placeholder="Search partners"
                      aria-label="Search partners"
                    />
                  </FilterBarSearch>
                  <NativeSelect size="sm" aria-label="Health" className="w-36" defaultValue="all">
                    <option value="all">All health</option>
                    <option value="red">At risk</option>
                  </NativeSelect>
                  <NativeSelect size="sm" aria-label="Region" className="w-36" defaultValue="all">
                    <option value="all">All regions</option>
                    <option value="EU">EU</option>
                  </NativeSelect>
                  <FilterBarSpacer />
                  <FilterBarCount>12 partners</FilterBarCount>
                </FilterBar>
              </div>
            </DocBlock>
          </DocSection>

          {/* ---------------------------------------------------------------- Shell */}
          <DocSection
            id="shell"
            title="App shell"
            description="One shell for every page. Feature pages render inside <main> and never re-implement navigation."
          >
            <div className="grid gap-3 md:grid-cols-3">
              {[
                [
                  "Desktop ≥ 1024px",
                  "Grouped sidebar (Work / Accounts / Workspace) that collapses to a 60px icon rail (button or [ key; remembered in a cookie). Footer: demo notice, data date, persona switcher, theme. Top bar: search ⌘K, bell, New task.",
                ],
                [
                  "Tablet 768–1023px",
                  "Icon rail with tooltips and badge dots; the same top bar. Persona and theme sit at the bottom of the rail.",
                ],
                [
                  "Phone < 768px",
                  "Top bar (logo, search, bell, +) and a bottom tab bar: My Day, Partners, Tasks, Alerts, More. More opens a bottom sheet with the remaining pages, persona, theme and the demo notice.",
                ],
              ].map(([title, body]) => (
                <Card key={title} as="div" padded variant="flat">
                  <p className="text-fg text-h3">{title}</p>
                  <p className="mt-1 text-fg-muted text-small">{body}</p>
                </Card>
              ))}
            </div>
            <DocBlock
              title="From a page"
              code={`"use client";
import { useShell } from "@/components/shell/shell-context";
const { openNewTask, openCommandPalette, data } = useShell();
openNewTask({ partnerId, title: "Follow up on QBR" });`}
            >
              <span />
            </DocBlock>
          </DocSection>

          {/* ---------------------------------------------------------------- Accessibility */}
          <DocSection
            id="a11y"
            title="Accessibility"
            description="WCAG 2.2 AA is the floor, in both themes."
          >
            <div className="grid gap-3 md:grid-cols-2">
              {[
                [
                  "Contrast",
                  "Every text token ≥ 4.5:1 on its surface (fg-subtle 4.8:1 worst case); status fg ≥ 5.7:1 on its soft background; accent button text 5.4:1 / 4.5:1.",
                ],
                [
                  "Focus",
                  "2px ring in --ring with 2px offset on everything focusable; inset variant in clipped lists. Never removed without a replacement.",
                ],
                [
                  "Targets",
                  "Buttons, inputs and menu rows grow to ≥ 40px on coarse pointers; the tab bar is 60px tall.",
                ],
                [
                  "Semantics",
                  "Landmarks (nav, main, search), skip link, one h1 per page, aria-current for navigation, aria-sort on sortable headers, role=progressbar on meters.",
                ],
                [
                  "Status",
                  "Colour is never alone: badges have text, deltas have sign and arrow, risk has bars, charts have direct labels or a table view.",
                ],
                [
                  "Motion",
                  "Respects prefers-reduced-motion globally; no parallax or auto-playing motion.",
                ],
              ].map(([title, body]) => (
                <div key={title} className="rounded-xl border border-line bg-surface p-4">
                  <p className="font-medium text-fg">{title}</p>
                  <p className="mt-1 text-fg-muted text-small">{body}</p>
                </div>
              ))}
            </div>
          </DocSection>
        </div>
      </div>

      <aside className="hidden xl:block">
        <nav aria-label="On this page" className="sticky top-[calc(var(--topbar-height)+2rem)]">
          <p className="eyebrow mb-2">On this page</p>
          <ul className="flex flex-col border-line border-l">
            {TOC.map((t) => (
              <li key={t.id}>
                <a
                  href={`#${t.id}`}
                  className="focus-ring -ml-px block border-transparent border-l py-1 pl-3 text-fg-subtle text-small transition-colors hover:border-line-strong hover:text-fg"
                >
                  {t.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    </div>
  );
}
