import "server-only";
import { readEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getFixtureRepository } from "./fixture";
import type { PartnerRepository } from "./repository";
import { createSupabaseRepository } from "./supabase";

export type { PartnerRepository } from "./repository";

/** The repository for the current request, chosen by DATA_SOURCE. */
export async function getRepository(): Promise<PartnerRepository> {
  if (readEnv().dataSource === "fixture") return getFixtureRepository();
  return createSupabaseRepository(await createSupabaseServerClient());
}
