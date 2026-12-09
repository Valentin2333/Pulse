import { describe, expect, it } from "vitest";
import {
  authEnv,
  authError,
  authorizeApiKey,
  authorizeCron,
  bearerToken,
  DEMO_INGEST_KEY,
  safeEqual,
} from "./auth";

const bearer = (token: string) => `Bearer ${token}`;

describe("bearerToken", () => {
  it("extracts the token from a Bearer header", () => {
    expect(bearerToken("Bearer abc123")).toBe("abc123");
    expect(bearerToken("bearer   abc123  ")).toBe("abc123");
  });

  it("rejects missing or malformed headers", () => {
    expect(bearerToken(null)).toBeNull();
    expect(bearerToken(undefined)).toBeNull();
    expect(bearerToken("")).toBeNull();
    expect(bearerToken("Basic abc")).toBeNull();
    expect(bearerToken("Bearer")).toBeNull();
    expect(bearerToken("Bearer a b")).toBeNull();
  });
});

describe("safeEqual", () => {
  it("compares strings of any length", () => {
    expect(safeEqual("secret", "secret")).toBe(true);
    expect(safeEqual("secret", "secreT")).toBe(false);
    expect(safeEqual("short", "a much longer value")).toBe(false);
  });
});

describe("authEnv", () => {
  it("treats blank values as unset", () => {
    expect(authEnv("fixture", { INGEST_API_KEY: "  ", CRON_SECRET: "" })).toEqual({
      dataSource: "fixture",
      ingestApiKey: undefined,
      cronSecret: undefined,
    });
    expect(authEnv("supabase", { INGEST_API_KEY: "k", CRON_SECRET: "c" })).toMatchObject({
      ingestApiKey: "k",
      cronSecret: "c",
    });
  });
});

describe("authorizeApiKey", () => {
  it("uses INGEST_API_KEY when set, in either mode", () => {
    for (const dataSource of ["fixture", "supabase"] as const) {
      const env = { dataSource, ingestApiKey: "real-key" };
      expect(authorizeApiKey(bearer("real-key"), env)).toEqual({ ok: true, mode: "key" });
      expect(authorizeApiKey(bearer("wrong"), env)).toMatchObject({ ok: false, status: 401 });
      expect(authorizeApiKey(bearer(DEMO_INGEST_KEY), env)).toMatchObject({
        ok: false,
        status: 401,
      });
      expect(authorizeApiKey(null, env)).toMatchObject({ ok: false, status: 401 });
    }
  });

  it("accepts the demo key only in fixture mode without INGEST_API_KEY", () => {
    expect(authorizeApiKey(bearer(DEMO_INGEST_KEY), { dataSource: "fixture" })).toEqual({
      ok: true,
      mode: "demo_key",
    });
    expect(authorizeApiKey(bearer("other"), { dataSource: "fixture" })).toMatchObject({
      ok: false,
      status: 401,
    });
    expect(authorizeApiKey(bearer(DEMO_INGEST_KEY), { dataSource: "supabase" })).toMatchObject({
      ok: false,
      status: 503,
    });
  });
});

describe("authorizeCron", () => {
  it("checks CRON_SECRET when set", () => {
    const env = { dataSource: "supabase" as const, cronSecret: "cron-secret" };
    expect(authorizeCron(bearer("cron-secret"), env)).toEqual({ ok: true, mode: "key" });
    expect(authorizeCron(bearer("nope"), env)).toMatchObject({ ok: false, status: 401 });
    expect(authorizeCron(undefined, env)).toMatchObject({ ok: false, status: 401 });
  });

  it("is open without CRON_SECRET in fixture mode only", () => {
    expect(authorizeCron(null, { dataSource: "fixture" })).toEqual({ ok: true, mode: "open" });
    expect(authorizeCron(null, { dataSource: "supabase" })).toMatchObject({
      ok: false,
      status: 503,
    });
  });
});

describe("authError", () => {
  it("returns JSON with a Bearer challenge on 401", async () => {
    const res = authError({ ok: false, status: 401, error: "Invalid API key" });
    expect(res.status).toBe(401);
    expect(res.headers.get("WWW-Authenticate")).toContain("Bearer");
    expect(await res.json()).toEqual({ error: "Invalid API key" });
    expect(
      authError({ ok: false, status: 503, error: "x" }).headers.get("WWW-Authenticate"),
    ).toBeNull();
  });
});
