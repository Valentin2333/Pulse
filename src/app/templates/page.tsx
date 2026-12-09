import { Building2 } from "lucide-react";
import type { Metadata } from "next";
import { z } from "zod";
import type { PickerPartner } from "@/components/templates/partner-picker";
import { ScrollOnChange } from "@/components/templates/scroll-on-change";
import { TemplateDetail } from "@/components/templates/template-detail";
import { TemplateList } from "@/components/templates/template-list";
import { EmptyState, PageHeader } from "@/components/ui/page-header";
import { AS_OF } from "@/lib/as-of";
import { getRepository } from "@/lib/data";
import {
  buildMergeContext,
  EMAIL_TEMPLATES,
  renderTemplate,
  suggestTemplate,
} from "@/lib/domain/templates";
import type { EmailTemplateKey } from "@/lib/domain/types";
import { getPortfolio } from "@/lib/portfolio";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Email templates" };

const keys = EMAIL_TEMPLATES.map((t) => t.key) as [EmailTemplateKey, ...EmailTemplateKey[]];

const ParamsSchema = z.object({
  t: z.enum(keys).catch(keys[0]),
  partner: z.uuid().optional().catch(undefined),
});

export default async function TemplatesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [raw, portfolio, session] = await Promise.all([searchParams, getPortfolio(), getSession()]);
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const params = ParamsSchema.parse({ t: first(raw.t), partner: first(raw.partner) });
  const template = EMAIL_TEMPLATES.find((t) => t.key === params.t) ?? EMAIL_TEMPLATES[0];

  const active = portfolio.partners.filter((s) => s.partner.status !== "churned");
  const userId = session.user.id;
  const isMine = (ownerId: string) => session.isLead || ownerId === userId;
  const suggestion = new Map(active.map((s) => [s.partner.id, suggestTemplate(s, s.renewal)]));
  const mine = active.filter((s) => isMine(s.partner.ownerId));

  if (template === undefined || active.length === 0) {
    return (
      <>
        <PageHeader title="Email templates" />
        <EmptyState icon={<Building2 />} title="No accounts to preview with">
          Templates are filled from live account data. Add or import partners first.
        </EmptyState>
      </>
    );
  }

  const suggestedCounts: Partial<Record<EmailTemplateKey, number>> = {};
  for (const s of mine) {
    const key = suggestion.get(s.partner.id);
    if (key !== undefined) suggestedCounts[key] = (suggestedCounts[key] ?? 0) + 1;
  }
  const suggestedFor = mine
    .filter((s) => suggestion.get(s.partner.id) === template.key)
    .map((s) => ({ id: s.partner.id, name: s.partner.name }));

  // Preview account: the one in the URL, else one of my accounts this template suits, else mine.
  const selected =
    active.find((s) => s.partner.id === params.partner) ??
    mine.find((s) => s.partner.id === suggestedFor[0]?.id) ??
    mine[0] ??
    active[0];
  if (selected === undefined) return null;

  const repo = await getRepository();
  const [contacts, escalations] = await Promise.all([
    repo.listContacts(selected.partner.id),
    repo.listEscalations(selected.partner.id),
  ]);
  const contact = contacts.find((c) => c.isPrimary) ?? contacts[0] ?? null;
  const context = buildMergeContext({
    summary: selected,
    contact,
    sender: session.user,
    renewal: selected.renewal,
    today: AS_OF,
    escalations,
  });
  const rendered = renderTemplate(template, context);

  const partners: PickerPartner[] = [...active]
    .sort(
      (a, b) =>
        Number(isMine(b.partner.ownerId)) - Number(isMine(a.partner.ownerId)) ||
        a.partner.name.localeCompare(b.partner.name),
    )
    .map((s) => ({
      id: s.partner.id,
      name: s.partner.name,
      owner: s.owner?.name ?? "",
      mine: isMine(s.partner.ownerId),
      suggested: isMine(s.partner.ownerId) && suggestion.get(s.partner.id) === template.key,
    }));

  const hrefFor = (key: EmailTemplateKey) =>
    `/templates?t=${key}${params.partner ? `&partner=${params.partner}` : ""}`;

  return (
    <>
      <PageHeader
        title="Email templates"
        description="Proven emails for renewals, QBRs, risk and relationship moments. Every template fills itself from an account's live data; preview it with any account, then send it from the account page."
      />
      <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[19rem_minmax(0,1fr)]">
        <aside className="min-w-0 lg:sticky lg:top-[calc(var(--topbar-height)+1.5rem)] lg:max-h-[calc(100dvh-var(--topbar-height)-3rem)] lg:self-start lg:overflow-y-auto lg:pr-1">
          <TemplateList
            templates={EMAIL_TEMPLATES}
            selected={template.key}
            hrefFor={hrefFor}
            suggestedCounts={suggestedCounts}
          />
        </aside>
        <ScrollOnChange watch={template.key} id="template-detail" className="min-w-0 scroll-mt-20">
          <TemplateDetail
            template={template}
            context={context}
            rendered={rendered}
            account={{
              id: selected.partner.id,
              name: selected.partner.name,
              contact:
                contact === null
                  ? null
                  : { name: contact.name, email: contact.email, title: contact.title },
              sender: { name: session.user.name, email: session.user.email },
            }}
            partners={partners}
            suggestedFor={suggestedFor}
          />
        </ScrollOnChange>
      </div>
    </>
  );
}
