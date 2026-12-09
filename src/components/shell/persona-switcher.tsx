"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import { useTransition } from "react";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/components/ui/cn";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { memberRoleLabel } from "@/components/ui/labels";
import { toast } from "@/components/ui/toast";
import { Tooltip } from "@/components/ui/tooltip";
import { switchPersona } from "@/lib/actions/persona";
import type { ShellMember } from "./types";

/** Hook: switch persona with a toast. */
export function usePersonaSwitch() {
  const [pending, startTransition] = useTransition();
  const switchTo = (member: ShellMember) =>
    startTransition(async () => {
      const result = await switchPersona(member.id);
      if (result.ok) {
        toast.success(`You are now ${member.name}`, {
          description: `${memberRoleLabel[member.role]} · views now show their book of business.`,
        });
      } else {
        toast.error(result.error);
      }
    });
  return { pending, switchTo };
}

/**
 * Persona switcher (demo "log in as"). `compact` renders only the avatar (sidebar rail).
 */
export function PersonaSwitcher({
  user,
  team,
  compact = false,
  side = "top",
  className,
}: {
  user: ShellMember;
  team: ShellMember[];
  compact?: boolean;
  side?: "top" | "right" | "bottom";
  className?: string;
}) {
  const { pending, switchTo } = usePersonaSwitch();
  const trigger = (
    // The accessible name starts with the visible name and role (WCAG 2.5.3), then the action.
    <DropdownMenuTrigger
      className={cn(
        "focus-ring group flex items-center rounded-lg text-left transition-colors hover:bg-hover data-[state=open]:bg-hover",
        compact ? "size-10 justify-center" : "w-full gap-2.5 px-2 py-1.5",
        pending && "opacity-60",
        className,
      )}
    >
      <Avatar name={user.name} size={compact ? "sm" : "md"} />
      {compact ? (
        <span className="sr-only">
          {user.name}, {memberRoleLabel[user.role]}, switch persona
        </span>
      ) : (
        <>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-medium text-fg text-small">{user.name}</span>
            <span className="sr-only">, </span>
            <span className="truncate text-caption text-fg-subtle">
              {memberRoleLabel[user.role]}
            </span>
            <span className="sr-only">, switch persona</span>
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
        </>
      )}
    </DropdownMenuTrigger>
  );
  return (
    <DropdownMenu>
      {compact ? (
        <Tooltip content={`${user.name} · switch persona`} side="right">
          {trigger}
        </Tooltip>
      ) : (
        trigger
      )}
      <DropdownMenuContent side={side} align="start" className="w-72">
        <DropdownMenuLabel>Act as team member</DropdownMenuLabel>
        {team.map((member) => (
          <DropdownMenuItem
            key={member.id}
            onSelect={() => {
              if (member.id !== user.id) switchTo(member);
            }}
            icon={<Avatar name={member.name} size="sm" />}
            className="min-h-11 [&_svg]:size-4"
          >
            <span className="flex items-center gap-2">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-fg">{member.name}</span>
                <span className="truncate text-caption text-fg-subtle">{member.title}</span>
              </span>
              {member.id === user.id ? (
                <Check className="text-accent-fg" aria-label="Current persona" />
              ) : null}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
