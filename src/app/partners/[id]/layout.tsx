import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getPortfolio } from "@/lib/portfolio";
import { PartnerIdParamSchema } from "@/lib/schemas";

/**
 * Validates the partner id above the route's loading boundary, so unknown or malformed ids
 * return a real 404 instead of a streamed not-found page with status 200.
 */
export default async function PartnerLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ id: string }>;
}) {
  const parsed = PartnerIdParamSchema.safeParse(await params);
  if (!parsed.success) notFound();
  const { partners } = await getPortfolio();
  if (!partners.some((s) => s.partner.id === parsed.data.id)) notFound();
  return children;
}
