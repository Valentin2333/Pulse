import type { PartnerSummary } from "@/lib/portfolio";
import type { Contact, Renewal, TeamMember } from "@/lib/types";
import type { EmailTemplate, MergeContext, MergeField, RenderedEmail } from "./types";

export const EMAIL_TEMPLATES: EmailTemplate[] = [];

export const MERGE_FIELDS: { field: MergeField; label: string; example: string }[] = [];

export interface MergeSource {
  summary: PartnerSummary;
  contact: Contact | null;
  sender: TeamMember;
  renewal: Renewal | null;
  today: string;
}

/** Builds merge values from live account data (formatted, e.g. "$1.6M", "−46.3%", "9 Jan 2027"). */
export function buildMergeContext(_source: MergeSource): MergeContext {
  throw new Error("not implemented");
}

/** Replaces {{field}} placeholders; unknown/missing ones become "[field]" and are reported. */
export function renderTemplate(
  _template: Pick<EmailTemplate, "subject" | "body">,
  _context: MergeContext,
): RenderedEmail {
  throw new Error("not implemented");
}

/** RFC 6068 mailto: link (subject/body percent-encoded, CRLF line breaks). */
export function mailtoHref(_to: string[], _subject: string, _body: string): string {
  throw new Error("not implemented");
}

/** Suggests the best template for an account's situation (e.g. spend drop → risk_check_in). */
export function suggestTemplate(
  _summary: PartnerSummary,
  _renewal: Renewal | null,
): EmailTemplate["key"] {
  throw new Error("not implemented");
}
