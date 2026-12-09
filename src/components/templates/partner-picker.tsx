"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { z } from "zod";
import { route } from "@/components/shell/nav-config";
import { Badge } from "@/components/ui/badge";
import { Combobox } from "@/components/ui/combobox";
import { Field } from "@/components/ui/field";

export interface PickerPartner {
  id: string;
  name: string;
  owner: string;
  mine: boolean;
  suggested: boolean;
}

/** Chooses the account whose live data fills the preview (kept in the URL as ?partner=). */
export function PartnerPicker({ partners, value }: { partners: PickerPartner[]; value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const onChange = (next: string | null) => {
    const id = z.uuid().safeParse(next);
    if (!id.success || id.data === value) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("partner", id.data);
    startTransition(() => {
      router.replace(route(`${pathname}?${params.toString()}`), { scroll: false });
    });
  };

  return (
    <Field label="Preview with account" hint={pending ? "Loading account data…" : undefined}>
      <Combobox
        options={partners.map((p) => ({
          value: p.id,
          label: p.name,
          keywords: [p.owner],
          meta: p.suggested ? (
            <Badge tone="accent" size="sm">
              Suggested
            </Badge>
          ) : p.mine ? (
            <Badge tone="neutral" size="sm">
              Mine
            </Badge>
          ) : undefined,
        }))}
        value={value}
        onValueChange={onChange}
        placeholder="Choose an account"
        searchPlaceholder="Search accounts or owners…"
        emptyText="No matching accounts"
        className="sm:w-72"
      />
    </Field>
  );
}
