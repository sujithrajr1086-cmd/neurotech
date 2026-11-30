import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  env: { NEUROTECH_RUNTIME: "supabase" },
  typescript: { tsconfigPath: "tsconfig.vercel.json" },
  outputFileTracingRoot: process.cwd(),
  webpack(config) {
    config.resolve.alias[path.resolve(process.cwd(), "server/bindings")] = path.resolve(process.cwd(), "server/supabase-db.ts");
    config.resolve.alias[path.resolve(process.cwd(), "app/student-auth")] = path.resolve(process.cwd(), "server/supabase-auth.ts");
    return config;
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
