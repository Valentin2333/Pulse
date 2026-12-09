import { Eye, FileCode2, Mail, Sparkles } from "lucide-react";
import Link from "next/link";
import { CopyButton } from "@/components/data/copy-button";
import { route } from "@/components/shell/nav-config";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Card, CardHeader, CardSection } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MERGE_FIELDS } from "@/lib/domain/templates";
import type { EmailTemplate, MergeContext, RenderedEmail } from "@/lib/domain/types";
import { categoryIcon, categoryLabel, categoryTone } from "./categories";
import { FieldChip, MergePreview, MergeSource } from "./merge-text";
import { PartnerPicker, type PickerPartner } from "./partner-picker";

export interface PreviewAccount {
  id: string;
  name: string;
  contact: { name: string; email: string; title: string } | null;
  sender: { name: string; email: string };
}

/** Why a missing field is empty, in words an AM understands. */
const MISSING_REASON: Partial<Record<string, string>> = {
  contact_first_name: "the account has no contacts on file",
  contact_name: "the account has no contacts on file",
  proposed_acv: "no renewal proposal has been recorded yet",
  open_escalation: "the account has no open escalation",
  expansion_idea: "there is no expansion signal for this account",
  suggested_region: "there is no new-region expansion signal for this account",
  days_to_renewal: "the renewal date has passed",
  decline_rate: "there is no recent decline-rate data",
};

export function TemplateDetail({
  template,
  context,
  rendered,
  account,
  partners,
  suggestedFor,
}: {
  template: EmailTemplate;
  context: MergeContext;
  rendered: RenderedEmail;
  account: PreviewAccount;
  partners: PickerPartner[];
  /** Names of the user's accounts this template is suggested for right now. */
  suggestedFor: { id: string; name: string }[];
}) {
  const Icon = categoryIcon[template.category];
  const source = `Subject: ${template.subject}\n\n${template.body}`;
  const filled = `Subject: ${rendered.subject}\n\n${rendered.body}`;
  const fieldsUsed = new Set(
    [...`${template.subject}\n${template.body}`.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)].map(
      (m) => m[1] ?? "",
    ),
  );

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <Card aria-labelledby="template-title">
        <div className="flex flex-col gap-4 px-4 pt-4 pb-4 sm:px-5 sm:pt-5 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge tone={categoryTone[template.category]} icon={<Icon aria-hidden="true" />}>
                {categoryLabel[template.category]}
              </Badge>
              <span className="text-caption text-fg-subtle">
                {fieldsUsed.size} merge {fieldsUsed.size === 1 ? "field" : "fields"}
              </span>
            </div>
            <h2 id="template-title" className="text-balance text-fg text-h2">
              {template.name}
            </h2>
            <p className="mt-1 max-w-xl text-pretty text-fg-muted text-small">
              <span className="font-medium text-fg">When to use: </span>
              {template.description}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <CopyButton
              text={source}
              label="Copy template"
              what="Template copied with merge fields"
              variant="secondary"
              size="md"
            />
            <Link
              href={route(`/partners/${account.id}?action=email&template=${template.key}`)}
              className={buttonClass({ variant: "primary" })}
            >
              <Mail className="size-4" aria-hidden="true" />
              Use with {account.name.length > 18 ? "this account" : account.name}
            </Link>
          </div>
        </div>
        {suggestedFor.length > 0 ? (
          <div className="flex items-start gap-2 border-line border-t bg-sunken/60 px-4 py-2.5 text-small sm:px-5">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-accent-fg" aria-hidden="true" />
            <p className="min-w-0 text-fg-muted">
              Suggested now for{" "}
              {suggestedFor.slice(0, 4).map((p, i, list) => (
                <span key={p.id}>
                  <Link
                    href={route(`/templates?t=${template.key}&partner=${p.id}`)}
                    scroll={false}
                    replace
                    className="font-medium text-fg underline decoration-line-strong underline-offset-2 hover:decoration-fg"
                  >
                    {p.name}
                  </Link>
                  {i < list.length - 1 ? ", " : ""}
                </span>
              ))}
              {suggestedFor.length > 4 ? ` and ${suggestedFor.length - 4} more` : ""} in your book,
              based on their current signals.
            </p>
          </div>
        ) : null}
      </Card>

      <Card aria-label="Template preview and source">
        <Tabs defaultValue="preview">
          <TabsList aria-label="View" className="mb-0 px-2.5 pt-1.5 sm:px-3.5">
            <TabsTrigger value="preview" icon={<Eye />}>
              Live preview
            </TabsTrigger>
            <TabsTrigger value="source" icon={<FileCode2 />}>
              Template
            </TabsTrigger>
          </TabsList>

          <TabsContent value="preview" className="pt-0" data-testid="template-preview">
            <div className="flex flex-col gap-3 border-line border-b px-4 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-5">
              <PartnerPicker partners={partners} value={account.id} />
              <CopyButton
                text={filled}
                label="Copy email"
                what="Filled email copied"
                variant="secondary"
                size="md"
              />
            </div>
            <dl className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 border-line border-b px-4 py-3 text-small sm:px-5">
              <dt className="text-fg-subtle">From</dt>
              <dd className="truncate text-fg">
                {account.sender.name}{" "}
                <span className="text-fg-subtle">&lt;{account.sender.email}&gt;</span>
              </dd>
              <dt className="text-fg-subtle">To</dt>
              <dd className="truncate text-fg">
                {account.contact === null ? (
                  <span className="text-warning-fg">No contact on file</span>
                ) : (
                  <>
                    {account.contact.name}{" "}
                    <span className="text-fg-subtle">
                      &lt;{account.contact.email}&gt; · {account.contact.title}
                    </span>
                  </>
                )}
              </dd>
              <dt className="text-fg-subtle">Subject</dt>
              <dd className="font-medium text-fg" data-testid="template-preview-subject">
                <MergePreview text={template.subject} context={context} />
              </dd>
            </dl>
            <div className="px-4 py-4 sm:px-5">
              {rendered.missing.length > 0 ? (
                <Callout
                  tone="warning"
                  className="mb-4"
                  title="Some fields have no value for this account"
                >
                  <ul className="list-disc pl-4">
                    {rendered.missing.map((f) => (
                      <li key={f}>
                        <span className="font-mono">{f}</span>
                        {MISSING_REASON[f] ? `: ${MISSING_REASON[f]}` : ""}. Fill it in before
                        sending.
                      </li>
                    ))}
                  </ul>
                </Callout>
              ) : null}
              <div className="max-w-[68ch] whitespace-pre-wrap break-words text-body text-fg leading-6">
                <MergePreview text={template.body} context={context} />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="source" className="pt-0">
            <dl className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 border-line border-b px-4 py-3 text-small sm:px-5">
              <dt className="text-fg-subtle">Subject</dt>
              <dd className="font-medium text-fg leading-6">
                <MergeSource text={template.subject} />
              </dd>
            </dl>
            <div className="max-w-[68ch] whitespace-pre-wrap break-words px-4 py-4 text-body text-fg leading-7 sm:px-5">
              <MergeSource text={template.body} />
            </div>
          </TabsContent>
        </Tabs>
      </Card>

      <Card aria-labelledby="merge-fields-title">
        <CardHeader
          id="merge-fields-title"
          title="Merge fields"
          description={`Values come from ${account.name}'s live data as of the demo date. Fields used in this template are marked.`}
          divider
        />
        <Table
          className="hidden rounded-t-none border-0 shadow-none lg:block"
          stickyHeader={false}
          aria-labelledby="merge-fields-title"
        >
          <TableHeader>
            <tr>
              <TableHead>Field</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Example</TableHead>
              <TableHead>{account.name}</TableHead>
            </tr>
          </TableHeader>
          <TableBody>
            {MERGE_FIELDS.map((f) => {
              const used = fieldsUsed.has(f.field);
              const value = context[f.field];
              return (
                // Unused fields sit on a sunken wash (token colours keep AA contrast; no opacity).
                <TableRow key={f.field} className={used ? undefined : "[&>td]:bg-sunken"}>
                  <TableCell className="h-10 py-1.5">
                    <span className="inline-flex items-center gap-2">
                      <FieldChip name={f.field} />
                      {used ? (
                        <Badge tone="accent" size="sm">
                          Used
                        </Badge>
                      ) : null}
                    </span>
                  </TableCell>
                  <TableCell muted className="h-10 py-1.5 text-small">
                    {f.label}
                  </TableCell>
                  <TableCell muted className="h-10 py-1.5 text-small">
                    {f.example}
                  </TableCell>
                  <TableCell className="h-10 max-w-64 truncate py-1.5 text-small">
                    {value === undefined || value === "" ? (
                      <span className="text-fg-subtle">No value</span>
                    ) : (
                      value
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        <ul className="flex flex-col lg:hidden [&>li+li]:border-line-subtle [&>li+li]:border-t">
          {MERGE_FIELDS.map((f) => {
            const value = context[f.field];
            return (
              <li key={f.field} className="px-4 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <FieldChip name={f.field} />
                  {fieldsUsed.has(f.field) ? (
                    <Badge tone="accent" size="sm">
                      Used
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-1 text-fg-muted text-small">{f.label}</p>
                <p className="mt-0.5 truncate text-caption text-fg-subtle">
                  {value === undefined || value === ""
                    ? `e.g. ${f.example}`
                    : `${account.name}: ${value}`}
                </p>
              </li>
            );
          })}
        </ul>
        <CardSection divided className="text-caption text-fg-subtle">
          Write <span className="font-mono">{"{{field_name}}"}</span> in a subject or body. Fields
          without a value are left as <span className="font-mono">[field_name]</span> so they are
          easy to spot before sending.
        </CardSection>
      </Card>
    </div>
  );
}
