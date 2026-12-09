/** Static token documentation for the style guide (values mirror globals.css). */

export interface ColorToken {
  /** CSS variable without the leading dashes. */
  name: string;
  /** Tailwind utility example. */
  utility: string;
  light: string;
  dark: string;
  usage: string;
}

export const SURFACE_TOKENS: ColorToken[] = [
  {
    name: "canvas",
    utility: "bg-canvas",
    light: "#f7f7f8",
    dark: "#0b0b0d",
    usage: "Page background behind everything.",
  },
  {
    name: "surface",
    utility: "bg-surface",
    light: "#ffffff",
    dark: "#141417",
    usage: "Cards, tables, sidebar.",
  },
  {
    name: "raised",
    utility: "bg-raised",
    light: "#ffffff",
    dark: "#1a1a1e",
    usage: "Elements lifted off a card (secondary buttons in dark).",
  },
  {
    name: "overlay",
    utility: "bg-overlay",
    light: "#ffffff",
    dark: "#1c1c21",
    usage: "Menus, popovers, dialogs, toasts.",
  },
  {
    name: "sunken",
    utility: "bg-sunken",
    light: "#f2f2f4",
    dark: "#0f0f12",
    usage: "Wells, inputs in dark mode, card footers, segmented tracks.",
  },
  {
    name: "hover",
    utility: "bg-hover",
    light: "rgb(24 24 27 / 4.5%)",
    dark: "rgb(255 255 255 / 5%)",
    usage: "Hover wash on rows, menu items, ghost buttons.",
  },
  {
    name: "active",
    utility: "bg-active",
    light: "rgb(24 24 27 / 8%)",
    dark: "rgb(255 255 255 / 9%)",
    usage: "Selected nav item, pressed state.",
  },
];

export const TEXT_TOKENS: ColorToken[] = [
  {
    name: "fg",
    utility: "text-fg",
    light: "#18181b",
    dark: "#ededf0",
    usage: "Primary text, headings, numbers. 17:1 / 15:1.",
  },
  {
    name: "fg-muted",
    utility: "text-fg-muted",
    light: "#55555e",
    dark: "#a6a6b0",
    usage: "Secondary text, descriptions. 7.4:1 / 7.6:1.",
  },
  {
    name: "fg-subtle",
    utility: "text-fg-subtle",
    light: "#6c6c76",
    dark: "#83838e",
    usage: "Meta, captions, placeholders, axis labels. ≥ 4.8:1.",
  },
  {
    name: "fg-disabled",
    utility: "text-fg-disabled",
    light: "#a1a1aa",
    dark: "#55555e",
    usage: "Disabled text only (exempt from contrast).",
  },
  {
    name: "fg-on-accent",
    utility: "text-fg-on-accent",
    light: "#ffffff",
    dark: "#ffffff",
    usage: "Text on accent fills. 5.4:1 / 4.5:1.",
  },
];

export const BORDER_TOKENS: ColorToken[] = [
  {
    name: "line-subtle",
    utility: "border-line-subtle",
    light: "#efeff2",
    dark: "#1e1e23",
    usage: "Row dividers inside tables and lists.",
  },
  {
    name: "line",
    utility: "border-line",
    light: "#e5e5ea",
    dark: "#26262c",
    usage: "Default card and section borders.",
  },
  {
    name: "line-strong",
    utility: "border-line-strong",
    light: "#d3d3da",
    dark: "#36363e",
    usage: "Inputs, secondary buttons, dashed empty states.",
  },
];

export const ACCENT_TOKENS: ColorToken[] = [
  {
    name: "accent",
    utility: "bg-accent",
    light: "#2a62df",
    dark: "#3570e8",
    usage: "Primary buttons, selected states, focus. One per view.",
  },
  {
    name: "accent-hover",
    utility: "hover:bg-accent-hover",
    light: "#2456c8",
    dark: "#4a80f0",
    usage: "Hover on accent fills.",
  },
  {
    name: "accent-fg",
    utility: "text-accent-fg",
    light: "#1f56cc",
    dark: "#7aa7ff",
    usage: "Links and accent text on surfaces. 6.4:1 / 7.7:1.",
  },
  {
    name: "accent-soft",
    utility: "bg-accent-soft",
    light: "#edf2fd",
    dark: "rgb(53 112 232 / 16%)",
    usage: "Selected rows, accent badges.",
  },
  {
    name: "ring",
    utility: "outline-ring",
    light: "#2a62df",
    dark: "#5b8ff5",
    usage: "Focus ring (2px, 2px offset).",
  },
];

export interface StatusToken {
  tone: "positive" | "warning" | "critical" | "info" | "neutral";
  meaning: string;
  /** Dots, bars, chart-like marks (not behind text). */
  solid: [string, string];
  /** Fill behind badge text (white, or dark for warning), ≥ 4.5:1 in both themes. */
  fill: [string, string];
  fg: [string, string];
}

export const STATUS_TOKENS: StatusToken[] = [
  {
    tone: "positive",
    meaning: "Healthy, done, up-is-good deltas",
    solid: ["#0aac23", "#0aac23"],
    fill: ["#13802b", "#13802b"],
    fg: ["#0d6b20", "#5cd26e"],
  },
  {
    tone: "warning",
    meaning: "Watch, due soon, needs attention",
    solid: ["#fbb315", "#fbb315"],
    fill: ["#fbb315", "#fbb315"],
    fg: ["#8a5000", "#f3c14f"],
  },
  {
    tone: "critical",
    meaning: "At risk, overdue, errors, destructive",
    solid: ["#dc3c3d", "#dc3c3d"],
    fill: ["#d4383a", "#d93b3d"],
    fg: ["#b4232a", "#ff8c86"],
  },
  {
    tone: "info",
    meaning: "Informational, in progress, reminders",
    solid: ["#257de0", "#338ced"],
    fill: ["#1f6fd1", "#1f6fd1"],
    fg: ["#1d5bb5", "#7fb3ff"],
  },
  {
    tone: "neutral",
    meaning: "Metadata, churned, not started",
    solid: ["#8b8b95", "#6e6e79"],
    fill: ["#62626c", "#5e5e68"],
    fg: ["#55555e", "#a6a6b0"],
  },
];

export const SERIES: { slot: number; hue: string; light: string; dark: string }[] = [
  { slot: 1, hue: "Blue", light: "#257de0", dark: "#338ced" },
  { slot: 2, hue: "Orange", light: "#f47230", dark: "#e76624" },
  { slot: 3, hue: "Aqua", light: "#00b894", dark: "#00a888" },
  { slot: 4, hue: "Yellow", light: "#f2a600", dark: "#d28e05" },
  { slot: 5, hue: "Magenta", light: "#ee7fac", dark: "#e24d8b" },
  { slot: 6, hue: "Green", light: "#008a17", dark: "#0aac23" },
  { slot: 7, hue: "Violet", light: "#6a4ce2", dark: "#9887ef" },
  { slot: 8, hue: "Red", light: "#ec4647", dark: "#eb6263" },
];

export const CHART_CHROME: ColorToken[] = [
  {
    name: "chart-grid",
    utility: "stroke-chart-grid",
    light: "#ececf0",
    dark: "#222227",
    usage: "Hairline gridlines.",
  },
  {
    name: "chart-axis",
    utility: "stroke-chart-axis",
    light: "#c8c8cf",
    dark: "#3c3c45",
    usage: "Baseline / axis line.",
  },
  {
    name: "chart-text",
    utility: "fill-chart-text",
    light: "#6c6c76",
    dark: "#83838e",
    usage: "Tick labels, legends.",
  },
  {
    name: "chart-muted",
    utility: "fill-chart-muted",
    light: "#d4d4da",
    dark: "#36363e",
    usage: "De-emphasised series, 'Other'.",
  },
];

export const TYPE_SCALE: { token: string; spec: string; sample: string; usage: string }[] = [
  {
    token: "text-display",
    spec: "32 / 40 · 600 · −2.5%",
    sample: "$63.9M card spend",
    usage: "Hero numbers, empty marketing moments.",
  },
  {
    token: "text-h1",
    spec: "24 / 32 · 600 · −2% (28/36 on ≥ md)",
    sample: "Good morning, Maya",
    usage: "Page title (PageHeader).",
  },
  {
    token: "text-h2",
    spec: "18 / 26 · 600 · −1.5%",
    sample: "Renewals this quarter",
    usage: "Section headings, dialog titles.",
  },
  { token: "text-h3", spec: "15 / 22 · 600 · −1%", sample: "Health score", usage: "Card titles." },
  {
    token: "text-body",
    spec: "14 / 22 · 400",
    sample: "Card spend fell 46% in the last 30 days.",
    usage: "Default UI and reading text.",
  },
  {
    token: "text-small",
    spec: "13 / 20 · 400",
    sample: "Last contacted 12 days ago",
    usage: "Labels, secondary rows, nav.",
  },
  {
    token: "text-caption",
    spec: "12 / 16 · 400",
    sample: "Data as of 30 Nov 2026",
    usage: "Meta, hints, table headers.",
  },
  {
    token: "text-micro",
    spec: "11 / 14 · 500 · +2%",
    sample: "WORK · ACCOUNTS",
    usage: "Eyebrows (`.eyebrow`), count pills.",
  },
];

export const RADII: { token: string; value: string; usage: string }[] = [
  { token: "rounded-xs", value: "4px", usage: "Tiny chips, focus targets" },
  { token: "rounded-sm", value: "6px", usage: "Badges, kbd" },
  { token: "rounded-md", value: "8px", usage: "Buttons, inputs, menu items" },
  { token: "rounded-lg", value: "10px", usage: "Menus, popovers, callouts" },
  { token: "rounded-xl", value: "12px", usage: "Cards, tables, dialogs" },
  { token: "rounded-2xl", value: "16px", usage: "Bottom sheets" },
  { token: "rounded-full", value: "9999px", usage: "Avatars, pills, switches" },
];

export const SHADOWS: { token: string; usage: string }[] = [
  { token: "shadow-xs", usage: "Cards, inputs, buttons at rest" },
  { token: "shadow-sm", usage: "Selected segment, small lifts" },
  { token: "shadow-md", usage: "Hovered interactive cards, tooltips" },
  { token: "shadow-lg", usage: "Menus, popovers, dialogs, toasts" },
];

export const MOTION: { token: string; value: string; usage: string }[] = [
  { token: "--duration-instant", value: "80ms", usage: "Exit of small popovers" },
  { token: "--duration-fast", value: "140ms", usage: "Hover, colour, menu enter" },
  { token: "--duration-base", value: "200ms", usage: "Dialog enter, sidebar collapse" },
  { token: "--duration-slow", value: "320ms", usage: "Sheets sliding in" },
  { token: "ease-standard", value: "cubic-bezier(0.2, 0, 0, 1)", usage: "State changes in place" },
  {
    token: "ease-enter",
    value: "cubic-bezier(0.16, 1, 0.3, 1)",
    usage: "Things appearing (decelerate)",
  },
  { token: "ease-exit", value: "cubic-bezier(0.4, 0, 1, 1)", usage: "Things leaving (accelerate)" },
];

export const SPACING = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16];

export const ANIMATIONS = [
  "animate-fade-in / -out",
  "animate-content-in / -out",
  "animate-pop-in / -out",
  "animate-sheet-in-{right,left,bottom} / -out-*",
];
