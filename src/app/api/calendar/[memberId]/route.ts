import { z } from "zod";
import { serverError } from "@/app/api/_lib/repository";
import { AS_OF, nowIso } from "@/lib/as-of";
import { getRepository } from "@/lib/data";
import { buildIcs, type IcsEvent } from "@/lib/domain";
import { formatCurrency } from "@/lib/format";

export const dynamic = "force-dynamic";

const MemberId = z.uuid();
const CLOSED = new Set(["closed_won", "closed_lost"]);
/** Renewal reminders fire a week ahead. */
const RENEWAL_ALARM_MINUTES = 7 * 24 * 60;

/**
 * GET /api/calendar/<memberId> (also /api/calendar/<memberId>.ics)
 *
 * Subscribable iCalendar feed: the member's open tasks (all-day on the due date, with an alarm
 * at remindAt when set) and the upcoming renewal dates of their accounts (all accounts for the
 * team lead). Unauthenticated by design so calendar apps can subscribe; the id is a UUID.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ memberId: string }> },
): Promise<Response> {
  const raw = (await params).memberId.replace(/\.ics$/i, "");
  const parsed = MemberId.safeParse(raw);
  if (!parsed.success) {
    return Response.json({ error: "memberId must be a UUID" }, { status: 400 });
  }
  try {
    const repo = await getRepository();
    const member = (await repo.listTeam()).find((m) => m.id === parsed.data);
    if (member === undefined) {
      return Response.json({ error: "Unknown team member" }, { status: 404 });
    }
    const [tasks, partners, renewals] = await Promise.all([
      repo.listTasks({ ownerId: member.id, status: "open" }),
      repo.listPartners(),
      repo.listRenewals(),
    ]);
    const origin = new URL(request.url).origin;
    const partnerBy = new Map(partners.map((p) => [p.id, p]));

    const taskEvents = tasks.map((t): IcsEvent => {
      const partner = t.partnerId === null ? undefined : partnerBy.get(t.partnerId);
      const event: IcsEvent = {
        uid: `task-${t.id}@pulse.example`,
        start: t.dueDate,
        title: t.title,
        description: [
          partner === undefined ? null : `Account: ${partner.name}`,
          `Priority: ${t.priority}`,
          t.description,
        ]
          .filter((line): line is string => line !== null && line !== "")
          .join("\n"),
        url: partner === undefined ? `${origin}/tasks` : `${origin}/partners/${partner.id}`,
      };
      // All-day events start at 00:00 on the due date; a reminder later that day is a negative
      // offset (alarm after start).
      if (t.remindAt !== null) {
        event.alarmMinutesBefore = Math.round(
          (Date.parse(`${t.dueDate}T00:00:00Z`) - Date.parse(t.remindAt)) / 60_000,
        );
      }
      return event;
    });

    const renewalEvents = renewals
      .filter((r) => r.renewalDate >= AS_OF && !CLOSED.has(r.stage))
      .flatMap((r): IcsEvent[] => {
        const partner = partnerBy.get(r.partnerId);
        if (partner === undefined || partner.status === "churned") return [];
        if (member.role !== "lead" && partner.ownerId !== member.id) return [];
        return [
          {
            uid: `renewal-${r.id}-${r.renewalDate}@pulse.example`,
            start: r.renewalDate,
            title: `Renewal: ${partner.name}`,
            description: `Current ACV ${formatCurrency(r.currentAcv)}. Stage: ${r.stage.replace("_", " ")}. Forecast: ${r.forecast.replace("_", " ")}.${r.nextStep ? `\nNext step: ${r.nextStep}` : ""}`,
            url: `${origin}/partners/${partner.id}`,
            alarmMinutesBefore: RENEWAL_ALARM_MINUTES,
          },
        ];
      });

    const ics = buildIcs(`Pulse · ${member.name}`, [...taskEvents, ...renewalEvents], nowIso());
    const slug = member.name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    return new Response(ics, {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `inline; filename="pulse-${slug}.ics"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return serverError(err);
  }
}
