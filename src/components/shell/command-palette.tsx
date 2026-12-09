"use client";

import { Command } from "cmdk";
import {
  ArrowLeft,
  CornerDownLeft,
  Mail,
  MessageSquarePlus,
  Moon,
  Plus,
  Search,
  UserRoundCog,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { PartnerHealthBadge } from "@/components/ui/badge";
import { cn } from "@/components/ui/cn";
import { DialogOverlay } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { memberRoleLabel } from "@/components/ui/labels";
import { menuItemClass } from "@/components/ui/select";
import { ALL_NAV_ITEMS, route } from "./nav-config";
import { usePersonaSwitch } from "./persona-switcher";
import { useTheme } from "./theme-toggle";
import type { ShellMember, ShellPartner } from "./types";

type Page = "root" | "log" | "email" | "persona";

const PAGE_TITLE: Record<Exclude<Page, "root">, string> = {
  log: "Log activity on…",
  email: "Compose email to…",
  persona: "Switch persona to…",
};

const groupClass =
  "[&_[cmdk-group-heading]]:eyebrow [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1.5";

function Item({
  value,
  keywords,
  onSelect,
  icon,
  children,
  hint,
}: {
  value: string;
  keywords?: string[];
  onSelect: () => void;
  icon?: ReactNode;
  children: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <Command.Item
      value={value}
      keywords={keywords}
      onSelect={onSelect}
      className={cn(menuItemClass, "group min-h-10 gap-3 px-2.5")}
    >
      {icon ? (
        <span className="flex size-5 shrink-0 items-center justify-center text-fg-subtle">
          {icon}
        </span>
      ) : null}
      <span className="flex min-w-0 flex-1 items-center gap-2">{children}</span>
      {hint ? (
        <span className="flex shrink-0 items-center gap-2 text-caption text-fg-subtle">{hint}</span>
      ) : null}
    </Command.Item>
  );
}

/** ⌘K / Ctrl+K palette: partners, pages and actions. Keyboard-first. */
export function CommandPalette({
  open,
  onOpenChange,
  partners,
  team,
  user,
  onNewTask,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  partners: ShellPartner[];
  team: ShellMember[];
  user: ShellMember | null;
  onNewTask: (partnerId?: string | null) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { toggle } = useTheme();
  const { switchTo } = usePersonaSwitch();
  const [page, setPage] = useState<Page>("root");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!open) {
      setPage("root");
      setSearch("");
    }
  }, [open]);

  const currentPartner = useMemo(() => {
    const match = /^\/partners\/([0-9a-f-]{36})/.exec(pathname);
    return match ? partners.find((p) => p.id === match[1]) : undefined;
  }, [pathname, partners]);

  const run = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };
  const go = (href: string) => run(() => router.push(route(href)));
  const goPage = (next: Page) => {
    setPage(next);
    setSearch("");
  };

  const partnerItems = (action: "open" | "log" | "email") =>
    partners.map((p) => (
      <Item
        key={`${action}-${p.id}`}
        value={`${action} ${p.name} ${p.id}`}
        keywords={[p.name, ...(p.ownerName ? [p.ownerName] : [])]}
        onSelect={() =>
          go(action === "open" ? `/partners/${p.id}` : `/partners/${p.id}?action=${action}`)
        }
        icon={<Avatar name={p.name} size="xs" />}
        hint={
          <>
            {p.ownerName ? <span className="hidden sm:inline">{p.ownerName}</span> : null}
            <PartnerHealthBadge status={p.status} score={p.score} band={p.band} size="sm" />
          </>
        }
      >
        <span className="truncate">{p.name}</span>
      </Item>
    ));

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogOverlay className="bg-backdrop/70" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-x-2 top-2 z-50 mx-auto flex max-h-[min(36rem,calc(100dvh-1rem))] max-w-2xl flex-col overflow-hidden rounded-xl border border-line bg-overlay shadow-lg outline-none data-[state=closed]:animate-content-out data-[state=open]:animate-content-in sm:top-[12vh]"
        >
          <DialogPrimitive.Title className="sr-only">Command palette</DialogPrimitive.Title>
          <Command
            loop
            className="flex min-h-0 flex-1 flex-col"
            onKeyDown={(e) => {
              if (page !== "root" && e.key === "Backspace" && search === "") {
                e.preventDefault();
                goPage("root");
              }
            }}
          >
            <div className="flex items-center gap-2.5 border-line border-b px-4">
              {page === "root" ? (
                <Search className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
              ) : (
                <button
                  type="button"
                  onClick={() => goPage("root")}
                  aria-label="Back"
                  className="focus-ring -ml-1 flex size-7 items-center justify-center rounded-md text-fg-subtle hover:bg-hover hover:text-fg"
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </button>
              )}
              {page !== "root" ? (
                <span className="shrink-0 rounded-md bg-gray-4 px-1.5 py-0.5 font-medium text-caption text-fg-muted dark:bg-gray-5">
                  {PAGE_TITLE[page]}
                </span>
              ) : null}
              <Command.Input
                value={search}
                onValueChange={setSearch}
                placeholder={page === "root" ? "Search partners, pages and actions…" : "Search…"}
                className="h-13 w-full min-w-0 bg-transparent text-[15px] text-fg outline-none placeholder:text-fg-subtle"
              />
              <Kbd className="hidden sm:inline-flex">Esc</Kbd>
            </div>
            <Command.List className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 [scroll-padding-block:0.5rem]">
              <Command.Empty className="px-3 py-10 text-center text-fg-subtle text-small">
                No results for “{search}”
              </Command.Empty>

              {page === "root" ? (
                <>
                  {currentPartner ? (
                    <Command.Group heading={currentPartner.name} className={groupClass}>
                      <Item
                        value={`ctx log ${currentPartner.name}`}
                        onSelect={() => go(`/partners/${currentPartner.id}?action=log`)}
                        icon={<MessageSquarePlus />}
                      >
                        Log activity on {currentPartner.name}
                      </Item>
                      <Item
                        value={`ctx email ${currentPartner.name}`}
                        onSelect={() => go(`/partners/${currentPartner.id}?action=email`)}
                        icon={<Mail />}
                      >
                        Compose email to {currentPartner.name}
                      </Item>
                      <Item
                        value={`ctx task ${currentPartner.name}`}
                        onSelect={() => run(() => onNewTask(currentPartner.id))}
                        icon={<Plus />}
                      >
                        New task on {currentPartner.name}
                      </Item>
                    </Command.Group>
                  ) : null}
                  <Command.Group heading="Actions" className={groupClass}>
                    <Item
                      value="action new task"
                      keywords={["create", "todo", "reminder"]}
                      onSelect={() => run(() => onNewTask(null))}
                      icon={<Plus />}
                      hint={<Kbd className="hidden sm:inline-flex">C</Kbd>}
                    >
                      New task
                    </Item>
                    <Item
                      value="action log activity"
                      keywords={["note", "call", "meeting"]}
                      onSelect={() => goPage("log")}
                      icon={<MessageSquarePlus />}
                    >
                      Log activity…
                    </Item>
                    <Item
                      value="action compose email"
                      keywords={["mail", "template"]}
                      onSelect={() => goPage("email")}
                      icon={<Mail />}
                    >
                      Compose email…
                    </Item>
                    {user ? (
                      <Item
                        value="action switch persona"
                        keywords={["user", "login", "act as"]}
                        onSelect={() => goPage("persona")}
                        icon={<UserRoundCog />}
                      >
                        Switch persona…
                      </Item>
                    ) : null}
                    <Item
                      value="action toggle theme"
                      keywords={["dark", "light", "mode"]}
                      onSelect={() => run(toggle)}
                      icon={<Moon />}
                    >
                      Toggle light / dark theme
                    </Item>
                  </Command.Group>
                  <Command.Group heading="Pages" className={groupClass}>
                    {ALL_NAV_ITEMS.map((item) => (
                      <Item
                        key={item.href}
                        value={`page ${item.label}`}
                        keywords={["go", item.label]}
                        onSelect={() => go(item.href)}
                        icon={<item.Icon />}
                        hint={
                          <CornerDownLeft className="size-3.5 opacity-0 group-data-[selected=true]:opacity-100" />
                        }
                      >
                        {item.label}
                      </Item>
                    ))}
                  </Command.Group>
                  {partners.length > 0 ? (
                    <Command.Group heading="Partners" className={groupClass}>
                      {partnerItems("open")}
                    </Command.Group>
                  ) : null}
                </>
              ) : null}

              {page === "log" ? (
                <Command.Group className={groupClass}>{partnerItems("log")}</Command.Group>
              ) : null}
              {page === "email" ? (
                <Command.Group className={groupClass}>{partnerItems("email")}</Command.Group>
              ) : null}
              {page === "persona" && user ? (
                <Command.Group className={groupClass}>
                  {team.map((m) => (
                    <Item
                      key={m.id}
                      value={`persona ${m.name}`}
                      keywords={[m.name, m.title]}
                      onSelect={() => run(() => m.id !== user.id && switchTo(m))}
                      icon={<Avatar name={m.name} size="xs" />}
                      hint={m.id === user.id ? "Current" : memberRoleLabel[m.role]}
                    >
                      <span className="truncate">{m.name}</span>
                      <span className="hidden truncate text-fg-subtle sm:inline">{m.title}</span>
                    </Item>
                  ))}
                </Command.Group>
              ) : null}
            </Command.List>
            <div className="hidden items-center gap-4 border-line border-t bg-sunken/60 px-4 py-2 text-caption text-fg-subtle sm:flex">
              <span className="flex items-center gap-1.5">
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd> navigate
              </span>
              <span className="flex items-center gap-1.5">
                <Kbd>↵</Kbd> select
              </span>
              {page !== "root" ? (
                <span className="flex items-center gap-1.5">
                  <Kbd>⌫</Kbd> back
                </span>
              ) : null}
              <span className="ml-auto flex items-center gap-1.5">
                <Kbd>Esc</Kbd> close
              </span>
            </div>
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
