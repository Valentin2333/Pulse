"use client";

import { type FormEvent, useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Field, FieldGroup } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { contactRoleLabel } from "@/components/ui/labels";
import { SegmentedControl } from "@/components/ui/radio-group";
import { toast } from "@/components/ui/toast";
import { logActivity } from "@/lib/actions/activity";
import { nowIso } from "@/lib/as-of";
import { NewNoteSchema } from "@/lib/schemas";
import type { Note, NoteType } from "@/lib/types";
import type { AccountClientData } from "./account-context";
import { NOTE_ICON } from "./activity-icons";

type Errors = Record<string, string[] | undefined>;

const TYPE_OPTIONS: { value: NoteType; label: string }[] = [
  { value: "call", label: "Call" },
  { value: "meeting", label: "Meeting" },
  { value: "QBR", label: "QBR" },
  { value: "email", label: "Email" },
  { value: "internal", label: "Internal" },
  { value: "escalation", label: "Escalation" },
];

const SUBMIT_LABEL: Record<NoteType, string> = {
  call: "Log call",
  meeting: "Log meeting",
  QBR: "Log QBR",
  email: "Log email",
  internal: "Save internal note",
  escalation: "Log escalation",
};

const BODY_PLACEHOLDER: Record<NoteType, string> = {
  call: "What was discussed, what was agreed, and the next step…",
  meeting: "Attendees, decisions and follow-ups…",
  QBR: "Results reviewed, asks from the partner, agreed priorities…",
  email: "Summary of the email you sent…",
  internal: "Context for the team (not shared with the partner)…",
  escalation: "Issue, impact on cardholders, owner and next update…",
};

/**
 * Log-activity form (type, contact, subject, body). Validates with the shared zod schema before
 * calling the server action; `onOptimistic` lets a timeline show the entry immediately.
 */
export function ActivityComposer({
  data,
  defaultType = "call",
  defaultContactId = null,
  onDone,
  onCancel,
  onOptimistic,
  autoFocus = false,
  compact = false,
}: {
  data: AccountClientData;
  defaultType?: NoteType;
  defaultContactId?: string | null;
  onDone?: () => void;
  onCancel?: () => void;
  onOptimistic?: (note: Note) => void;
  autoFocus?: boolean;
  /** Inline on the timeline: tighter spacing. */
  compact?: boolean;
}) {
  const id = useId();
  const [type, setType] = useState<NoteType>(defaultType);
  const [contactId, setContactId] = useState<string>(defaultContactId ?? "");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = {
      partnerId: data.partnerId,
      type,
      subject,
      body,
      contactId: contactId === "" ? null : contactId,
    };
    const local = NewNoteSchema.safeParse(input);
    if (!local.success) {
      const next: Errors = {};
      for (const issue of local.error.issues) {
        const key = String(issue.path[0] ?? "form");
        next[key] = [...(next[key] ?? []), issue.message];
      }
      setErrors(next);
      setFormError(null);
      return;
    }
    setErrors({});
    setFormError(null);
    startTransition(async () => {
      onOptimistic?.({
        id: `optimistic-${Date.now()}`,
        partnerId: data.partnerId,
        createdAt: nowIso(),
        type: local.data.type,
        subject: local.data.subject,
        body: local.data.body,
        authorId: data.user.id,
        contactId: local.data.contactId,
      });
      const result = await logActivity(input);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        setFormError(result.error);
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Activity logged", {
        description: `${data.partnerName} · added to the timeline`,
      });
      setSubject("");
      setBody("");
      onDone?.();
    });
  };

  const contactOptions = data.contacts;

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label="Log activity"
      data-testid="activity-composer"
      className={compact ? "flex flex-col gap-3.5" : "flex flex-col gap-4"}
    >
      <FieldGroup label="Type" error={errors.type}>
        <div className="scrollbar-none -mx-1 overflow-x-auto px-1">
          <SegmentedControl
            aria-label="Activity type"
            value={type}
            onValueChange={setType}
            options={TYPE_OPTIONS.map((o) => {
              const Icon = NOTE_ICON[o.value];
              return { ...o, icon: <Icon aria-hidden="true" /> };
            })}
          />
        </div>
      </FieldGroup>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field
          label="Contact"
          labelAside="Optional"
          error={errors.contactId}
          hint={type === "internal" ? "Internal notes don't update last contacted." : undefined}
        >
          <NativeSelect
            value={contactId}
            onChange={(e) => setContactId(e.target.value)}
            disabled={contactOptions.length === 0}
          >
            <option value="">
              {contactOptions.length === 0 ? "No contacts yet" : "No contact"}
            </option>
            {contactOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {contactRoleLabel[c.role]}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Subject" labelAside="Optional" error={errors.subject}>
          <Input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            maxLength={200}
            placeholder="e.g. Renewal timeline call"
          />
        </Field>
      </div>

      <Field
        label="Notes"
        required
        error={errors.body}
        id={`${id}-body`}
        labelAside={body.length > 4500 ? `${body.length}/5000` : undefined}
      >
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={BODY_PLACEHOLDER[type]}
          maxLength={5000}
          rows={compact ? 3 : 5}
          autoFocus={autoFocus}
        />
      </Field>

      {formError && !errors.body ? (
        <Callout tone="critical" role="alert">
          {formError}
        </Callout>
      ) : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
        {onCancel ? (
          <Button variant="ghost" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" variant="primary" loading={pending}>
          {SUBMIT_LABEL[type]}
        </Button>
      </div>
    </form>
  );
}
