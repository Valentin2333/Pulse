"use client";

import { CalendarArrowDown, CalendarPlus, Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { toast } from "@/components/ui/toast";

/** Subscribe-to-calendar card: copies the webcal:// feed URL, or downloads a one-off .ics. */
export function CalendarSubscribe({ userId }: { userId: string }) {
  const path = `/api/calendar/${userId}.ics`;
  const [origin, setOrigin] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => setOrigin(window.location.origin), []);

  const webcal = origin ? `${origin.replace(/^https?:/, "webcal:")}${path}` : path;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(webcal);
      setCopied(true);
      toast.success("Calendar link copied", {
        description: "Paste it into “Add calendar from URL” in your calendar app.",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy", { description: webcal });
    }
  };

  return (
    <Card aria-labelledby="calendar-heading" data-testid="calendar-subscribe">
      <CardHeader
        id="calendar-heading"
        title="Reminders in your calendar"
        icon={<CalendarPlus />}
        description="Open tasks and renewal dates as a live feed. Reminders fire as calendar alarms."
      />
      <div className="flex flex-col gap-2 px-4 pt-3 pb-4 sm:px-5">
        <code
          className="block truncate rounded-md border border-line bg-sunken px-2.5 py-1.5 font-mono text-caption text-fg-muted"
          title={webcal}
          data-testid="calendar-url"
        >
          {webcal}
        </code>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="primary"
            leadingIcon={copied ? <Check /> : <Copy />}
            onClick={copy}
            data-testid="calendar-copy"
          >
            {copied ? "Copied" : "Copy subscribe link"}
          </Button>
          <a href={path} download className={buttonClass({ size: "sm" })}>
            <CalendarArrowDown aria-hidden="true" />
            Download .ics
          </a>
        </div>
        <span aria-live="polite" className="sr-only">
          {copied ? "Calendar link copied to clipboard" : ""}
        </span>
      </div>
    </Card>
  );
}
