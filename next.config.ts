import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["pg"],
  agentRules: false,
  devIndicators: false,
  // A importação aceita extratos de até 2 MB; o padrão das server actions é 1 MB.
  experimental: { agentUpgrade: false, serverActions: { bodySizeLimit: "3mb" } },
};

export default nextConfig;
