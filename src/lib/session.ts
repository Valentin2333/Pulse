import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { z } from "zod";
import { getRepository } from "@/lib/data";
import type { TeamMember } from "@/lib/types";

export const PERSONA_COOKIE = "pulse_persona";
/** Default persona: the AM who owns the v1 story accounts. */
export const DEFAULT_PERSONA_NAME = "Maya Lindqvist";

export interface Session {
  user: TeamMember;
  team: TeamMember[];
  isLead: boolean;
}

/** The current demo persona (cookie), falling back to the default AM. Cached per request. */
export const getSession = cache(async (): Promise<Session> => {
  const team = await (await getRepository()).listTeam();
  const store = await cookies();
  const raw = z.uuid().safeParse(store.get(PERSONA_COOKIE)?.value);
  const user =
    (raw.success ? team.find((m) => m.id === raw.data) : undefined) ??
    team.find((m) => m.name === DEFAULT_PERSONA_NAME) ??
    team[0];
  if (user === undefined) throw new Error("No team members in the dataset");
  return { user, team, isLead: user.role === "lead" };
});
