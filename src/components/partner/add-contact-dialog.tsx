"use client";

import { type FormEvent, useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field, FieldGroup } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import { contactRoleLabel, sentimentLabel } from "@/components/ui/labels";
import { SegmentedControl } from "@/components/ui/radio-group";
import { toast } from "@/components/ui/toast";
import { addContact } from "@/lib/actions/contacts";
import { contactRoles, NewContactSchema, sentiments } from "@/lib/schemas";
import type { ContactRole, Sentiment } from "@/lib/types";

type Errors = Record<string, string[] | undefined>;

export function AddContactDialog({
  partnerId,
  open,
  role: defaultRole,
  onOpenChange,
}: {
  partnerId: string;
  open: boolean;
  role?: ContactRole;
  onOpenChange: (open: boolean) => void;
}) {
  const formId = "add-contact-form";
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ContactRole>("champion");
  const [sentiment, setSentiment] = useState<Sentiment>("neutral");
  const [isPrimary, setIsPrimary] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;
    setName("");
    setTitle("");
    setEmail("");
    setRole(defaultRole ?? "champion");
    setSentiment("neutral");
    setIsPrimary(false);
    setErrors({});
    setFormError(null);
  }, [open, defaultRole]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = { partnerId, name, title, email, role, sentiment, isPrimary };
    const local = NewContactSchema.safeParse(input);
    if (!local.success) {
      const next: Errors = {};
      for (const issue of local.error.issues) {
        const key = String(issue.path[0] ?? "form");
        next[key] = [...(next[key] ?? []), issue.message];
      }
      setErrors(next);
      return;
    }
    setErrors({});
    startTransition(async () => {
      const result = await addContact(input);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        setFormError(result.error);
        return;
      }
      toast.success(`${result.data.name} added`, {
        description: `${contactRoleLabel[result.data.role]} · ${result.data.title}`,
      });
      onOpenChange(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Add contact"
        description="Map a stakeholder so coverage gaps and email merge fields stay accurate."
      >
        <DialogBody>
          <form
            id={formId}
            onSubmit={submit}
            noValidate
            className="flex flex-col gap-4 pb-2"
            data-testid="add-contact-form"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" required error={errors.name}>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="off"
                  autoFocus
                />
              </Field>
              <Field label="Job title" required error={errors.title}>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. VP Payments"
                  autoComplete="off"
                />
              </Field>
            </div>
            <Field label="Email" required error={errors.email}>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="off"
                inputMode="email"
              />
            </Field>
            <Field label="Role" required error={errors.role}>
              <NativeSelect value={role} onChange={(e) => setRole(e.target.value as ContactRole)}>
                {contactRoles.map((r) => (
                  <option key={r} value={r}>
                    {contactRoleLabel[r]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <FieldGroup label="Sentiment" error={errors.sentiment}>
              <SegmentedControl
                aria-label="Sentiment"
                value={sentiment}
                onValueChange={setSentiment}
                options={sentiments.map((s) => ({ value: s, label: sentimentLabel[s] }))}
              />
            </FieldGroup>
            <Checkbox
              checked={isPrimary}
              onCheckedChange={setIsPrimary}
              label="Primary contact"
              description="Preselected as the recipient in the email composer."
            />
            {formError ? (
              <Callout tone="critical" role="alert">
                {formError}
              </Callout>
            ) : null}
          </form>
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" form={formId} variant="primary" loading={pending}>
            Add contact
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
