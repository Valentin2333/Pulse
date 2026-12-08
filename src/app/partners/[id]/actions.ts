"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRepository } from "@/lib/data";
import { readEnv } from "@/lib/env";
import { NewNoteSchema, PartnerIdParamSchema } from "@/lib/schemas";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface NoteFormState {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: { type?: string[]; body?: string[]; partnerId?: string[] };
  /** Echoed back on error so the form keeps what the user typed. */
  values?: { type?: string; body?: string };
  /** Changes on every successful submit so the client can reset. */
  submittedAt?: number;
}

function asString(value: FormDataEntryValue | null): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export async function addNoteAction(
  _prev: NoteFormState,
  formData: FormData,
): Promise<NoteFormState> {
  const raw = {
    partnerId: asString(formData.get("partnerId")),
    type: asString(formData.get("type")),
    body: asString(formData.get("body")),
  };
  const values = { type: raw.type, body: raw.body };
  const parsed = NewNoteSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please fix the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values,
    };
  }

  let authorId: string | null = null;
  if (readEnv().dataSource === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    if (data.user === null) {
      return { status: "error", message: "Sign in to add notes.", values };
    }
    authorId = data.user.id;
  }

  try {
    const repo = await getRepository();
    const partner = await repo.getPartner(parsed.data.partnerId);
    if (partner === null) {
      return { status: "error", message: "This partner no longer exists.", values };
    }
    await repo.addNote(parsed.data, authorId);
  } catch {
    return { status: "error", message: "Could not save the note. Please try again.", values };
  }

  revalidatePath(`/partners/${parsed.data.partnerId}`);
  revalidatePath("/");
  revalidatePath("/alerts");
  revalidatePath("/renewals");
  return { status: "success", message: "Note added.", submittedAt: Date.now() };
}

export interface SignInState {
  error?: string;
}

/** Supabase mode only: anonymous sign-in so a visitor can act as the demo AM. */
export async function signInAsDemoAction(
  _prev: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const parsed = PartnerIdParamSchema.safeParse({ id: asString(formData.get("partnerId")) });
  if (!parsed.success) return { error: "Invalid partner." };
  if (readEnv().dataSource !== "supabase") return {};
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInAnonymously();
  if (error) return { error: "Could not start a demo session. Please try again." };
  revalidatePath(`/partners/${parsed.data.id}`);
  return {};
}
