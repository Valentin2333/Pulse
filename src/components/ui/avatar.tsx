import type { CSSProperties } from "react";
import { initials } from "@/lib/format";
import { cn } from "./cn";

export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

const sizeClass: Record<AvatarSize, string> = {
  xs: "size-5 text-[9px]",
  sm: "size-6 text-[10px]",
  md: "size-8 text-caption",
  lg: "size-10 text-small",
  xl: "size-14 text-h3",
};

/** Stable 1–8 index from a string (FNV-1a), so a person keeps their colour everywhere. */
export function avatarHue(name: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) {
    hash ^= name.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return ((hash >>> 0) % 8) + 1;
}

/** Eight well-separated OKLCH hues (blue, violet, teal, green, amber, rose, cyan, orange). */
const AVATAR_HUES = [255, 295, 185, 145, 80, 355, 220, 40];

function avatarStyle(name: string): CSSProperties {
  const h = AVATAR_HUES[avatarHue(name) - 1] ?? 255;
  return {
    backgroundColor: `light-dark(oklch(0.93 0.045 ${h}), oklch(0.32 0.06 ${h}))`,
    color: `light-dark(oklch(0.44 0.12 ${h}), oklch(0.87 0.08 ${h}))`,
  };
}

export interface AvatarProps {
  /** Full name: drives initials, colour and the accessible label. */
  name: string;
  size?: AvatarSize;
  /** Decorative when the name is printed next to it (default true). */
  decorative?: boolean;
  /** Ring in the surface colour, for stacks and on photos. */
  ring?: boolean;
  className?: string;
}

/** Initials avatar with a deterministic colour per name. */
export function Avatar({
  name,
  size = "md",
  decorative = true,
  ring = false,
  className,
}: AvatarProps) {
  const classes = cn(
    "inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold tracking-tight",
    ring && "ring-2 ring-surface",
    sizeClass[size],
    className,
  );
  if (decorative) {
    return (
      <span aria-hidden="true" style={avatarStyle(name)} className={classes}>
        {initials(name)}
      </span>
    );
  }
  return (
    <span role="img" aria-label={name} title={name} style={avatarStyle(name)} className={classes}>
      {initials(name)}
    </span>
  );
}

/** Overlapping avatars with a "+N" overflow chip. The whole stack has one accessible label. */
export function AvatarStack({
  names,
  max = 4,
  size = "sm",
  className,
}: {
  names: string[];
  max?: number;
  size?: AvatarSize;
  className?: string;
}) {
  const shown = names.slice(0, max);
  const extra = names.length - shown.length;
  return (
    <span
      role="img"
      aria-label={names.join(", ")}
      className={cn("flex items-center -space-x-1.5", className)}
    >
      {shown.map((name) => (
        <Avatar key={name} name={name} size={size} ring />
      ))}
      {extra > 0 ? (
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 items-center justify-center rounded-full bg-gray-4 font-semibold text-fg-muted ring-2 ring-surface",
            sizeClass[size],
          )}
        >
          +{extra}
        </span>
      ) : null}
    </span>
  );
}
