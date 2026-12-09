"use server";

import { z } from "zod";
import { getRepository } from "@/lib/data";
import { ContactPatchSchema, NewContactSchema } from "@/lib/schemas";
import type { Contact } from "@/lib/types";
import { requireWriter } from "./guard";
import { type ActionResult, failure, invalid } from "./result";
import { revalidateWorkspace } from "./revalidate";

export async function addContact(input: unknown): Promise<ActionResult<Contact>> {
  const parsed = NewContactSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  await requireWriter();
  try {
    const contact = await (await getRepository()).addContact(parsed.data);
    revalidateWorkspace(contact.partnerId);
    return { ok: true, data: contact, message: "Contact added" };
  } catch {
    return failure("Could not add the contact.");
  }
}

export async function updateContact(input: unknown): Promise<ActionResult<Contact>> {
  const parsed = z.object({ id: z.uuid(), patch: ContactPatchSchema }).safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  await requireWriter();
  try {
    const contact = await (await getRepository()).updateContact(parsed.data.id, parsed.data.patch);
    revalidateWorkspace(contact.partnerId);
    return { ok: true, data: contact };
  } catch {
    return failure("Could not update the contact.");
  }
}
