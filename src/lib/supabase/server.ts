import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { readEnv } from "@/lib/env";

/** Per-request Supabase client bound to the user's auth cookies. */
export async function createSupabaseServerClient(): Promise<SupabaseClient> {
  const env = readEnv();
  if (env.supabaseUrl === undefined || env.supabaseAnonKey === undefined) {
    throw new Error("Supabase is not configured");
  }
  const cookieStore = await cookies();
  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of toSet) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component, where cookies are read-only. Safe to ignore:
          // sessions are refreshed by the server action / route handler that signs in.
        }
      },
    },
  });
}
