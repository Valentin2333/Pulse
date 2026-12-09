"use server";

import { z } from "zod";
import { getRepository } from "@/lib/data";
import { RenewalPatchSchema } from "@/lib/schemas";
import type { Renewal } from "@/lib/types";
import { requireWriter } from "./guard";
import { type ActionResult, failure, invalid } from "./result";
import { revalidateWorkspace } from "./revalidate";

/** Move a renewal through the pipeline / change its forecast, proposal or next step. */
export async function updateRenewal(input: unknown): Promise<ActionResult<Renewal>> {
  const parsed = z.object({ id: z.uuid(), patch: RenewalPatchSchema }).safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  await requireWriter();
  try {
    const renewal = await (await getRepository()).updateRenewal(parsed.data.id, parsed.data.patch);
    revalidateWorkspace(renewal.partnerId);
    return { ok: true, data: renewal, message: "Renewal updated" };
  } catch {
    return failure("Could not update the renewal.");
  }
}
