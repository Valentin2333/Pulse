import { z } from "zod";

const EnvSchema = z.object({
  DATA_SOURCE: z.enum(["fixture", "supabase"]).optional(),
  NEXT_PUBLIC_SUPABASE_URL: z.url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
});

export type DataSource = "fixture" | "supabase";

export interface Env {
  dataSource: DataSource;
  supabaseUrl: string | undefined;
  supabaseAnonKey: string | undefined;
}

function emptyToUndefined(value: string | undefined): string | undefined {
  return value === undefined || value.trim() === "" ? undefined : value;
}

/** Parses env once. Falls back to fixture mode when Supabase is not configured. */
export function readEnv(source: Record<string, string | undefined> = process.env): Env {
  const parsed = EnvSchema.parse({
    DATA_SOURCE: emptyToUndefined(source.DATA_SOURCE),
    NEXT_PUBLIC_SUPABASE_URL: emptyToUndefined(source.NEXT_PUBLIC_SUPABASE_URL),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: emptyToUndefined(source.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  });
  const supabaseConfigured =
    parsed.NEXT_PUBLIC_SUPABASE_URL !== undefined &&
    parsed.NEXT_PUBLIC_SUPABASE_ANON_KEY !== undefined;
  const dataSource = parsed.DATA_SOURCE ?? (supabaseConfigured ? "supabase" : "fixture");
  if (dataSource === "supabase" && !supabaseConfigured) {
    throw new Error(
      "DATA_SOURCE=supabase needs NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY",
    );
  }
  return {
    dataSource,
    supabaseUrl: parsed.NEXT_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: parsed.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };
}
