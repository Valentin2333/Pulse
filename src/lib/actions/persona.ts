"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { getRepository } from "@/lib/data";
import { PERSONA_COOKIE } from "@/lib/session";
import { type ActionResult, failure, invalid } from "./result";

/** Switch the demo persona (which team member you are acting as). */
export async function switchPersona(memberId: unknown): Promise<ActionResult> {
  const parsed = z.uuid().safeParse(memberId);
  if (!parsed.success) return invalid(parsed.error, "Unknown team member.");
  const team = await (await getRepository()).listTeam();
  if (!team.some((m) => m.id === parsed.data)) return failure("Unknown team member.");
  (await cookies()).set(PERSONA_COOKIE, parsed.data, {
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidatePath("/", "layout");
  return { ok: true, data: undefined };
}
