import type { NextConfig } from "next";

const config: NextConfig = {
  eslint: { ignoreDuringBuilds: true },
  serverExternalPackages: ["exceljs"],
};

export default config;
