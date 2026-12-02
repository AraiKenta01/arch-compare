import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // create-next-app の現在の既定値
  cacheComponents: true,
  partialPrefetching: true,
  // `next dev` が AGENTS.md を生成しないようにする
  agentRules: false,
  turbopack: {
    root: import.meta.dirname,
  },
};

export default nextConfig;
