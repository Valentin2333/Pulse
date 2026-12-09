import { Avatar } from "@/components/ui/avatar";
import { PartnerHealthBadge } from "@/components/ui/badge";
import {
  DataCardList,
  RowLink,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateShort } from "@/lib/format";
import { StageBadge } from "./badges";
import { ForecastSelect } from "./forecast-select";
import type { RenewalItem } from "./items";
import { type RenewalParams, type RenewalSortKey, renewalSortDir, renewalSortHref } from "./params";
import { AcvChange, DaysLeft, PlaybookDots } from "./renewal-card";

export function RenewalTable({
  items,
  params,
  showOwner,
}: {
  items: RenewalItem[];
  params: RenewalParams;
  showOwner: boolean;
}) {
  const dir = renewalSortDir(params);
  const head = (key: RenewalSortKey) =>
    ({
      sort: params.sort === key ? (dir === "asc" ? "ascending" : "descending") : "none",
      sortHref: renewalSortHref(params, key),
    }) as const;
  const closed = (i: RenewalItem) => i.stage === "closed_won" || i.stage === "closed_lost";

  return (
    <>
      <Table className="hidden md:block" aria-label="Renewals" data-testid="renewal-table">
        <TableHeader>
          <tr>
            <TableHead {...head("partner")}>Partner</TableHead>
            {showOwner ? (
              <TableHead {...head("owner")} className="hidden lg:table-cell">
                Owner
              </TableHead>
            ) : null}
            <TableHead {...head("date")}>Renewal</TableHead>
            <TableHead {...head("acv")} numeric>
              ACV → proposed
            </TableHead>
            <TableHead {...head("stage")}>Stage</TableHead>
            <TableHead {...head("forecast")}>Forecast</TableHead>
            <TableHead {...head("health")} className="hidden lg:table-cell">
              Health
            </TableHead>
            <TableHead className="hidden xl:table-cell">Playbook</TableHead>
          </tr>
        </TableHeader>
        <TableBody>
          {items.map((i) => (
            <TableRow key={i.id} data-testid="renewal-row" data-partner-id={i.partnerId}>
              <TableCell className="max-w-64">
                <RowLink
                  href={`/partners/${i.partnerId}?tab=renewal`}
                  className="relative block truncate after:hidden hover:underline"
                >
                  {i.partnerName}
                </RowLink>
                {i.nextStep ? (
                  <p className="truncate text-caption text-fg-subtle" title={i.nextStep}>
                    Next: {i.nextStep}
                  </p>
                ) : null}
              </TableCell>
              {showOwner ? (
                <TableCell className="hidden lg:table-cell">
                  <span className="flex items-center gap-2" title={i.ownerName}>
                    <Avatar name={i.ownerName} size="sm" />
                    <span className="truncate text-fg-muted text-small">
                      {i.ownerName.split(" ")[0]}
                    </span>
                  </span>
                </TableCell>
              ) : null}
              <TableCell>
                <span className="flex flex-col">
                  <span className="tabular">{formatDateShort(i.renewalDate)}</span>
                  <DaysLeft days={i.daysLeft} closed={closed(i)} />
                </span>
              </TableCell>
              <TableCell numeric>
                <AcvChange current={i.currentAcv} proposed={i.proposedAcv} />
              </TableCell>
              <TableCell>
                <StageBadge stage={i.stage} />
              </TableCell>
              <TableCell>
                <ForecastSelect renewalId={i.id} partnerName={i.partnerName} value={i.forecast} />
              </TableCell>
              <TableCell className="hidden lg:table-cell">
                <PartnerHealthBadge status="live" score={i.healthScore} band={i.band} />
              </TableCell>
              <TableCell className="hidden xl:table-cell">
                <PlaybookDots steps={i.playbook} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <DataCardList className="md:hidden" aria-label="Renewals">
        {items.map((i) => (
          <li key={i.id} data-testid="renewal-row" className="flex flex-col gap-2 px-4 py-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <RowLink
                  href={`/partners/${i.partnerId}?tab=renewal`}
                  className="relative block truncate after:hidden"
                >
                  {i.partnerName}
                </RowLink>
                <p className="text-caption text-fg-subtle">
                  {formatDateShort(i.renewalDate)} ·{" "}
                  <DaysLeft days={i.daysLeft} closed={closed(i)} />
                  {showOwner ? ` · ${i.ownerName}` : ""}
                </p>
              </div>
              <span className="text-small">
                <AcvChange current={i.currentAcv} proposed={i.proposedAcv} />
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StageBadge stage={i.stage} />
              <PartnerHealthBadge status="live" score={i.healthScore} band={i.band} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <PlaybookDots steps={i.playbook} />
              <ForecastSelect renewalId={i.id} partnerName={i.partnerName} value={i.forecast} />
            </div>
          </li>
        ))}
      </DataCardList>
    </>
  );
}
