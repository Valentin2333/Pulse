"use client";

import { Check, Copy, Mail, MoreHorizontal, Phone, Star, UserPlus, Users } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge, toneSolidClass } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { RelativeDate } from "@/components/ui/date-text";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import {
  contactRoleLabel,
  sentimentLabel,
  sentimentTone,
  severityTone,
} from "@/components/ui/labels";
import { toast } from "@/components/ui/toast";
import { Tooltip } from "@/components/ui/tooltip";
import { updateContact } from "@/lib/actions/contacts";
import type { StakeholderGap } from "@/lib/domain/types";
import { sentiments } from "@/lib/schemas";
import type { Contact, ContactPatch, ContactRole, Sentiment } from "@/lib/types";
import { useAccount } from "./account-context";

/** Relationship map lanes, most senior first. */
const ROLE_ORDER: ContactRole[] = [
  "exec_sponsor",
  "decision_maker",
  "champion",
  "finance",
  "technical",
  "operations",
];
const KEY_ROLES = new Set<ContactRole>(["exec_sponsor", "decision_maker", "champion"]);

function SentimentDot({ sentiment, className }: { sentiment: Sentiment; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "size-2 shrink-0 rounded-full",
        toneSolidClass[sentimentTone[sentiment]],
        className,
      )}
    />
  );
}

function GapFix({ gap }: { gap: StakeholderGap }) {
  const { openAddContact, openComposer, openLog } = useAccount();
  switch (gap.kind) {
    case "no_exec_sponsor":
      return (
        <Button size="sm" onClick={() => openAddContact("exec_sponsor")}>
          Add exec sponsor
        </Button>
      );
    case "no_champion":
      return (
        <Button size="sm" onClick={() => openAddContact("champion")}>
          Add champion
        </Button>
      );
    case "champion_cold":
      return (
        <Button
          size="sm"
          onClick={() =>
            openComposer({ template: "no_contact_follow_up", contactId: gap.contactId })
          }
        >
          Email champion
        </Button>
      );
    case "single_threaded":
      return (
        <Button size="sm" onClick={() => openAddContact()}>
          Add contact
        </Button>
      );
    case "negative_sentiment":
      return (
        <Button size="sm" onClick={() => openLog({ type: "call", contactId: gap.contactId })}>
          Log a call
        </Button>
      );
  }
}

const GAP_TITLE: Record<StakeholderGap["kind"], string> = {
  no_exec_sponsor: "No executive sponsor",
  no_champion: "No champion",
  single_threaded: "Single-threaded",
  negative_sentiment: "Negative sentiment",
  champion_cold: "Champion has gone cold",
};

function ContactCard({ contact }: { contact: Contact }) {
  const { openComposer, openLog } = useAccount();
  const [optimistic, apply] = useOptimistic(contact, (state, patch: ContactPatch) => ({
    ...state,
    ...patch,
  }));
  const [, startTransition] = useTransition();
  const [copied, setCopied] = useState(false);

  const update = (patch: ContactPatch, message: string) =>
    startTransition(async () => {
      apply(patch);
      const result = await updateContact({ id: contact.id, patch });
      if (!result.ok) toast.error(result.error);
      else toast.success(message);
    });

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      toast.success("Email address copied");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not access the clipboard.");
    }
  };

  const c = optimistic;
  return (
    <Card as="li" className="p-4" data-testid="contact-card">
      <div className="flex items-start gap-3">
        <Avatar name={c.name} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-medium text-body text-fg">
            <span className="truncate">{c.name}</span>
            {c.isPrimary ? (
              <Tooltip content="Primary contact">
                <Star
                  className="size-3.5 shrink-0 fill-warning text-warning"
                  aria-label="Primary contact"
                  role="img"
                />
              </Tooltip>
            ) : null}
          </p>
          <p className="truncate text-fg-muted text-small">{c.title}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <IconButton
              size="sm"
              aria-label={`Actions for ${c.name}`}
              icon={<MoreHorizontal aria-hidden="true" />}
              className="-mt-1 -mr-1"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Sentiment</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={c.sentiment}
              onValueChange={(v) => {
                const next = sentiments.find((s) => s === v);
                if (next && next !== c.sentiment)
                  update(
                    { sentiment: next },
                    `${c.name} marked ${sentimentLabel[next].toLowerCase()}`,
                  );
              }}
            >
              {sentiments.map((s) => (
                <DropdownMenuRadioItem key={s} value={s}>
                  <SentimentDot sentiment={s} />
                  {sentimentLabel[s]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            {c.isPrimary ? null : (
              <DropdownMenuItem
                icon={<Star />}
                onSelect={() => update({ isPrimary: true }, `${c.name} is now the primary contact`)}
              >
                Make primary
              </DropdownMenuItem>
            )}
            <DropdownMenuItem icon={<Mail />} onSelect={() => openComposer({ contactId: c.id })}>
              Compose email
            </DropdownMenuItem>
            <DropdownMenuItem
              icon={<Phone />}
              onSelect={() => openLog({ type: "call", contactId: c.id })}
            >
              Log a call
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <Badge tone={KEY_ROLES.has(c.role) ? "accent" : "neutral"}>
          {contactRoleLabel[c.role]}
        </Badge>
        <Badge tone={sentimentTone[c.sentiment]} dot data-testid="contact-sentiment">
          {sentimentLabel[c.sentiment]}
        </Badge>
      </div>

      <div className="mt-3 flex items-center gap-1 rounded-md border border-line bg-sunken/50 py-0.5 pr-0.5 pl-2.5">
        <a
          href={`mailto:${c.email}`}
          className="focus-ring min-w-0 flex-1 truncate rounded-sm text-fg-muted text-small hover:text-fg"
        >
          {c.email}
        </a>
        <IconButton
          size="sm"
          aria-label={copied ? "Copied" : `Copy ${c.name}'s email`}
          icon={copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          onClick={copyEmail}
        />
      </div>

      <p className="mt-3 text-caption text-fg-subtle">
        Last contacted{" "}
        {c.lastContactedAt ? (
          <RelativeDate value={c.lastContactedAt} className="font-medium text-fg-muted" />
        ) : (
          <span className="font-medium text-warning-fg">never</span>
        )}
      </p>
    </Card>
  );
}

function RelationshipMap({ contacts }: { contacts: Contact[] }) {
  return (
    <section
      aria-labelledby="map-heading"
      className="rounded-xl border border-line bg-surface p-4 shadow-xs sm:p-5"
    >
      <h2 id="map-heading" className="text-fg text-h3">
        Relationship map
      </h2>
      <p className="mt-0.5 text-caption text-fg-subtle">
        By role, most senior first. Dot = sentiment.
      </p>
      <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {ROLE_ORDER.map((role) => {
          const people = contacts.filter((c) => c.role === role);
          const missingKey = people.length === 0 && KEY_ROLES.has(role);
          return (
            <li
              key={role}
              className={cn(
                "flex min-h-24 flex-col gap-2 rounded-lg border p-2.5",
                missingKey
                  ? "border-warning-line border-dashed bg-warning-soft/40"
                  : people.length === 0
                    ? "border-line border-dashed"
                    : "border-line bg-sunken/40",
              )}
            >
              <p className="eyebrow">{contactRoleLabel[role]}</p>
              {people.length === 0 ? (
                <p
                  className={cn("text-caption", missingKey ? "text-warning-fg" : "text-fg-subtle")}
                >
                  {missingKey ? "Gap: nobody mapped" : "None"}
                </p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {people.map((c) => (
                    <li key={c.id} className="flex min-w-0 items-center gap-1.5">
                      <Avatar name={c.name} size="xs" />
                      <span className="min-w-0 flex-1 truncate text-fg text-small">{c.name}</span>
                      <SentimentDot sentiment={c.sentiment} />
                      <span className="sr-only">{sentimentLabel[c.sentiment]} sentiment</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function StakeholdersTab({ gaps }: { gaps: StakeholderGap[] }) {
  const { data, openAddContact } = useAccount();
  const contacts = [...data.contacts].sort(
    (a, b) =>
      Number(b.isPrimary) - Number(a.isPrimary) ||
      ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role),
  );
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="coverage-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="coverage-heading" className="text-fg text-h2">
              Coverage
            </h2>
            <p className="text-caption text-fg-subtle">
              Gaps in who you know and how recently you spoke
            </p>
          </div>
          <Button
            variant="primary"
            leadingIcon={<UserPlus aria-hidden="true" />}
            onClick={() => openAddContact()}
          >
            Add contact
          </Button>
        </div>
        {gaps.length === 0 ? (
          <Callout tone="positive" title="Coverage looks healthy">
            An exec sponsor and a warm champion are mapped, and you're multi-threaded.
          </Callout>
        ) : (
          <ul className="grid gap-2 lg:grid-cols-2" data-testid="stakeholder-gaps">
            {gaps.map((g) => (
              <li key={`${g.kind}-${g.contactId ?? ""}`}>
                <Callout
                  tone={severityTone[g.severity] === "neutral" ? "info" : severityTone[g.severity]}
                  title={GAP_TITLE[g.kind]}
                  action={<GapFix gap={g} />}
                  className="h-full"
                >
                  {g.message}
                </Callout>
              </li>
            ))}
          </ul>
        )}
      </section>

      {contacts.length > 0 ? <RelationshipMap contacts={contacts} /> : null}

      <section aria-labelledby="contacts-heading" className="flex flex-col gap-3">
        <h2 id="contacts-heading" className="flex items-baseline gap-2 text-fg text-h2">
          Contacts{" "}
          <span className="tabular font-normal text-body text-fg-subtle">{contacts.length}</span>
        </h2>
        {contacts.length === 0 ? (
          <EmptyState
            title="No contacts yet"
            icon={<Users />}
            action={
              <Button variant="primary" onClick={() => openAddContact("champion")}>
                Add the first contact
              </Button>
            }
          >
            Start with your champion, then add the decision maker and an exec sponsor.
          </EmptyState>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {contacts.map((c) => (
              <ContactCard key={c.id} contact={c} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
