import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typedRoutes: true,
  devIndicators: false,
  // Next 16 regenerates an AGENTS.md on `next dev`; this repo documents itself in README/PLAN.
  agentRules: false,
  // Docker builds set BUILD_STANDALONE=1 to get a self-contained server; Vercel builds don't.
  ...(process.env.BUILD_STANDALONE === "1" ? { output: "standalone" as const } : {}),
};

export default nextConfig;
