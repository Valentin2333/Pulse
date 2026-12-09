import "server-only";
import { readEnv } from "@/lib/env";
import { getSession } from "@/lib/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { TeamMember } from "@/lib/types";

/**
 * Returns the acting team member. In Supabase mode it also makes sure there is an auth session,
 * signing in anonymously on first write so RLS allows it (the demo has no passwords).
 */
export async function requireWriter(): Promise<TeamMember> {
  if (readEnv().dataSource === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    if (data.user === null) {
      const { error } = await supabase.auth.signInAnonymously();
      if (error) throw new Error(`Could not start a session: ${error.message}`);
    }
  }
  return (await getSession()).user;
}
