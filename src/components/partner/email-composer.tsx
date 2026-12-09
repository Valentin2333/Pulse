"use client";

import { Check, Copy, ExternalLink, Info, Star } from "lucide-react";
import { type ReactNode, useEffect, useMemo, useState, useTransition } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { cn } from "@/components/ui/cn";
import { Field, FieldGroup } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { contactRoleLabel } from "@/components/ui/labels";
import { SegmentedControl } from "@/components/ui/radio-group";
import { Sheet, SheetBody, SheetContent, SheetFooter } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { logEmailSent } from "@/lib/actions/activity";
import { EMAIL_TEMPLATES, MERGE_FIELDS, mailtoHref, renderTemplate } from "@/lib/domain/templates";
import type { EmailCategory, EmailTemplateKey, MergeField } from "@/lib/domain/types";
import type { AccountClientData, ComposerOptions } from "./account-context";

const CATEGORY_LABEL: Record<EmailCategory, string> = {
  renewal: "Renewal",
  qbr: "QBR",
  risk: "Risk",
  escalation: "Escalation",
  expansion: "Expansion",
  relationship: "Relationship",
};
const CATEGORIES = Object.keys(CATEGORY_LABEL) as EmailCategory[];

const FIELD_LABEL = new Map<string, string>(MERGE_FIELDS.map((f) => [f.field, f.label]));
const PLACEHOLDER = /\[([a-z0-9_]+)\]/g;

/** Unfilled merge placeholders ("[proposed_acv]") still present in the text. */
function unresolved(text: string): MergeField[] {
  const found: MergeField[] = [];
  for (const match of text.matchAll(PLACEHOLDER)) {
    const name = match[1] ?? "";
    const field = MERGE_FIELDS.find((f) => f.field === name)?.field;
    if (field !== undefined && !found.includes(field)) found.push(field);
  }
  return found;
}

/** Preview text with unfilled placeholders highlighted. */
function Highlighted({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(PLACEHOLDER)) {
    const index = match.index ?? 0;
    if (!FIELD_LABEL.has(match[1] ?? "")) continue;
    if (index > last) parts.push(text.slice(last, index));
    parts.push(
      <mark
        key={index}
        className="rounded-xs bg-warning-soft px-0.5 font-medium text-warning-fg ring-1 ring-warning-line"
      >
        {match[0]}
      </mark>,
    );
    last = index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

export function EmailComposer({
  data,
  open,
  options,
  onOpenChange,
}: {
  data: AccountClientData;
  open: boolean;
  options: ComposerOptions;
  onOpenChange: (open: boolean) => void;
}) {
  const primary = data.contacts.find((c) => c.isPrimary) ?? data.contacts[0];
  const [templateKey, setTemplateKey] = useState<EmailTemplateKey>(data.suggestedTemplate);
  const [recipients, setRecipients] = useState<string[]>([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [edited, setEdited] = useState(false);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [pending, startTransition] = useTransition();

  const template = EMAIL_TEMPLATES.find((t) => t.key === templateKey) ?? EMAIL_TEMPLATES[0];
  const greetingContact = recipients[0] ?? "none";

  const fill = (key: EmailTemplateKey, contactId: string) => {
    const t = EMAIL_TEMPLATES.find((x) => x.key === key);
    if (t === undefined) return;
    const ctx = data.mergeContexts[contactId] ?? data.mergeContexts.none ?? {};
    const rendered = renderTemplate(t, ctx);
    setSubject(rendered.subject);
    setBody(rendered.body);
    setEdited(false);
  };

  // Reset every time the sheet opens (suggested template, primary contact preselected).
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset only on open / new options.
  useEffect(() => {
    if (!open) return;
    const key = options.template ?? data.suggestedTemplate;
    const to = options.contactId ?? primary?.id;
    setTemplateKey(key);
    setRecipients(to ? [to] : []);
    setView("edit");
    fill(key, to ?? "none");
  }, [open, options]);

  const missing = useMemo(() => unresolved(`${subject}\n${body}`), [subject, body]);
  const toAddresses = recipients
    .map((id) => data.contacts.find((c) => c.id === id)?.email)
    .filter((e): e is string => e !== undefined);

  const changeTemplate = (key: EmailTemplateKey) => {
    setTemplateKey(key);
    fill(key, greetingContact);
  };

  const toggleRecipient = (id: string) => {
    const next = recipients.includes(id) ? recipients.filter((r) => r !== id) : [...recipients, id];
    setRecipients(next);
    // The greeting follows the first recipient until the user edits the text.
    if (!edited && (next[0] ?? "none") !== greetingContact) fill(templateKey, next[0] ?? "none");
  };

  const blocked =
    missing.length > 0 ||
    subject.trim() === "" ||
    body.trim() === "" ||
    (data.contacts.length > 0 && recipients.length === 0);

  const log = (how: "mail" | "copy") => {
    startTransition(async () => {
      const result = await logEmailSent({
        partnerId: data.partnerId,
        contactId: recipients[0] ?? null,
        subject,
        body,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(how === "mail" ? "Opened in your mail app" : "Email copied", {
        description: "Logged to the activity timeline.",
      });
      onOpenChange(false);
    });
  };

  const openInMail = () => {
    const link = document.createElement("a");
    link.href = mailtoHref(toAddresses, subject, body);
    link.rel = "noopener";
    link.click();
    log("mail");
  };

  const copy = async () => {
    const text = `To: ${toAddresses.join(", ")}\nSubject: ${subject}\n\n${body}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      toast.error("Could not access the clipboard. Select the text and copy it manually.");
      return;
    }
    log("copy");
  };

  const editor = (
    <div className="flex flex-col gap-4">
      <Field
        label="Template"
        hint={template?.description}
        labelAside={
          templateKey === data.suggestedTemplate ? (
            <span className="inline-flex items-center gap-1 text-accent-fg">
              <Star className="size-3" aria-hidden="true" /> Suggested for this account
            </span>
          ) : undefined
        }
      >
        <NativeSelect
          value={templateKey}
          onChange={(e) => changeTemplate(e.target.value as EmailTemplateKey)}
          data-testid="email-template"
        >
          {CATEGORIES.map((cat) => {
            const list = EMAIL_TEMPLATES.filter((t) => t.category === cat);
            if (list.length === 0) return null;
            return (
              <optgroup key={cat} label={CATEGORY_LABEL[cat]}>
                {list.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.name}
                    {t.key === data.suggestedTemplate ? " (suggested)" : ""}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </NativeSelect>
      </Field>

      <FieldGroup
        label="To"
        hint={
          data.contacts.length === 0
            ? "No contacts on this account yet. Add one on the Stakeholders tab."
            : "The greeting uses the first recipient."
        }
        error={
          data.contacts.length > 0 && recipients.length === 0
            ? "Pick at least one recipient."
            : null
        }
      >
        <ul className="flex flex-wrap gap-1.5">
          {data.contacts.map((c) => {
            const selected = recipients.includes(c.id);
            return (
              <li key={c.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleRecipient(c.id)}
                  title={`${c.email} · ${contactRoleLabel[c.role]}`}
                  className={cn(
                    "focus-ring inline-flex h-8 items-center gap-1.5 rounded-full border pr-2.5 pl-1 text-small transition-colors pointer-coarse:h-10",
                    selected
                      ? "border-accent-line bg-accent-soft text-accent-fg"
                      : "border-line bg-surface text-fg-muted hover:bg-hover hover:text-fg",
                  )}
                >
                  {selected ? (
                    <span className="flex size-6 items-center justify-center rounded-full bg-accent text-fg-on-accent">
                      <Check className="size-3.5" aria-hidden="true" />
                    </span>
                  ) : (
                    <Avatar name={c.name} size="sm" />
                  )}
                  <span className="font-medium">{c.name}</span>
                  <span className="hidden text-caption opacity-80 sm:inline">
                    {contactRoleLabel[c.role]}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </FieldGroup>

      <Field label="Subject" required>
        <Input
          value={subject}
          onChange={(e) => {
            setSubject(e.target.value);
            setEdited(true);
          }}
          maxLength={200}
        />
      </Field>
      <Field
        label="Message"
        required
        hint={edited ? "Changing the template replaces your edits." : undefined}
      >
        <Textarea
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            setEdited(true);
          }}
          rows={14}
          autoGrow={false}
          maxLength={5000}
          className="min-h-72 font-[inherit]"
        />
      </Field>
    </div>
  );

  const preview = (
    <section
      aria-label="Preview"
      className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-xs"
    >
      <dl className="flex flex-col gap-1 border-line border-b bg-sunken/60 px-4 py-3 text-small">
        <div className="flex gap-2">
          <dt className="w-14 shrink-0 text-fg-subtle">To</dt>
          <dd className="min-w-0 break-words text-fg">
            {toAddresses.length > 0 ? (
              toAddresses.join(", ")
            ) : (
              <span className="text-fg-subtle">No recipient</span>
            )}
          </dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-14 shrink-0 text-fg-subtle">Subject</dt>
          <dd className="min-w-0 break-words font-medium text-fg">
            <Highlighted text={subject} />
          </dd>
        </div>
      </dl>
      <div className="min-h-0 flex-1 overflow-y-auto whitespace-pre-wrap break-words px-4 py-4 text-body text-fg leading-relaxed">
        <Highlighted text={body} />
      </div>
    </section>
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="auto"
        title="Compose email"
        description={`To ${data.partnerName}, filled from live account data.`}
        className="max-md:h-dvh max-md:max-h-none max-md:rounded-none md:max-w-[min(64rem,calc(100vw-4rem))]"
        data-testid="email-composer"
      >
        <SheetBody className="flex flex-col gap-4 pb-4">
          <Callout tone="info" icon={<Info />}>
            Pulse doesn't send email. <strong className="font-medium">Open in mail app</strong>{" "}
            hands the draft to your own mail client, or{" "}
            <strong className="font-medium">Copy</strong> it to paste anywhere. Either way it's
            logged to the timeline.
          </Callout>

          <div className="lg:hidden">
            <SegmentedControl
              aria-label="Composer view"
              value={view}
              onValueChange={setView}
              fullWidth
              options={[
                { value: "edit", label: "Edit" },
                { value: "preview", label: "Preview" },
              ]}
            />
          </div>

          <div className="grid min-h-0 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className={cn(view === "preview" && "max-lg:hidden")}>{editor}</div>
            <div
              className={cn(
                "flex min-h-0 flex-col gap-3 lg:sticky lg:top-0",
                view === "edit" && "max-lg:hidden",
              )}
            >
              <p className="eyebrow max-lg:hidden">Preview</p>
              {preview}
            </div>
          </div>

          {missing.length > 0 ? (
            <Callout
              tone="warning"
              title={`${missing.length === 1 ? "1 merge field has" : `${missing.length} merge fields have`} no value`}
              role="status"
            >
              <span className="flex flex-wrap items-center gap-1">
                {missing.map((m) => (
                  <Badge key={m} tone="warning">
                    {FIELD_LABEL.get(m) ?? m}
                  </Badge>
                ))}
              </span>
              <span className="mt-1 block">
                Replace the highlighted{" "}
                <code className="font-mono text-caption">[placeholders]</code> or remove them before
                sending.
              </span>
            </Callout>
          ) : null}
        </SheetBody>
        <SheetFooter>
          <p className="mr-auto hidden text-caption text-fg-subtle sm:block">
            {blocked
              ? "Resolve the items above to continue."
              : "Sending happens in your mail client."}
          </p>
          <Button
            variant="secondary"
            leadingIcon={<Copy aria-hidden="true" />}
            onClick={copy}
            disabled={blocked || pending}
          >
            Copy &amp; log
          </Button>
          <Button
            variant="primary"
            leadingIcon={<ExternalLink aria-hidden="true" />}
            onClick={openInMail}
            disabled={blocked}
            loading={pending}
          >
            Open in mail app
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
