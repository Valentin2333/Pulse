"use server";

import { z } from "zod";
import { nowIso } from "@/lib/as-of";
import { getRepository } from "@/lib/data";
import { NewNoteSchema } from "@/lib/schemas";
import type { Note } from "@/lib/types";
import { requireWriter } from "./guard";
import { type ActionResult, failure, invalid } from "./result";
import { revalidateWorkspace } from "./revalidate";

/** Log a call / meeting / QBR / email / internal note. Marks the contact as reached. */
export async function logActivity(input: unknown): Promise<ActionResult<Note>> {
  const parsed = NewNoteSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const user = await requireWriter();
  try {
    const repo = await getRepository();
    if ((await repo.getPartner(parsed.data.partnerId)) === null) {
      return failure("This partner no longer exists.");
    }
    const note = await repo.addNote(parsed.data, user.id);
    if (parsed.data.contactId !== null && parsed.data.type !== "internal") {
      await repo.updateContact(parsed.data.contactId, { lastContactedAt: nowIso() });
    }
    revalidateWorkspace(note.partnerId);
    return { ok: true, data: note, message: "Activity logged" };
  } catch {
    return failure("Could not save. Please try again.");
  }
}

/** Log an email composed in Pulse (after it was opened in the mail client or copied). */
export async function logEmailSent(input: unknown): Promise<ActionResult<Note>> {
  const parsed = z
    .object({
      partnerId: z.uuid(),
      contactId: z.uuid().nullable(),
      subject: z.string().trim().min(1).max(200),
      body: z.string().trim().min(1).max(5000),
    })
    .safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return logActivity({ ...parsed.data, type: "email" });
}
