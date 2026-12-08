import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typedRoutes: true,
  devIndicators: false,
  // Next 16 regenerates an AGENTS.md on `next dev`; this repo documents itself in README/PLAN.
  agentRules: false,
};

export default nextConfig;
