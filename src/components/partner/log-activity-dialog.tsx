"use client";

import { Dialog, DialogBody, DialogContent } from "@/components/ui/dialog";
import type { AccountClientData, LogOptions } from "./account-context";
import { ActivityComposer } from "./activity-composer";

export function LogActivityDialog({
  data,
  open,
  options,
  onOpenChange,
}: {
  data: AccountClientData;
  open: boolean;
  options: LogOptions;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="lg"
        title="Log activity"
        description={`Record a touchpoint with ${data.partnerName}. It appears on the account timeline.`}
      >
        <DialogBody className="pb-5">
          {open ? (
            <ActivityComposer
              key={`${options.type ?? "call"}-${options.contactId ?? ""}`}
              data={data}
              defaultType={options.type}
              defaultContactId={options.contactId ?? null}
              autoFocus
              onDone={() => onOpenChange(false)}
              onCancel={() => onOpenChange(false)}
            />
          ) : null}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
