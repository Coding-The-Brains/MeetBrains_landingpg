import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle: the box has no Node toolchain and only ~0.5GB free RAM, so the
  // build happens off-box and only .next/standalone + static assets are shipped.
  output: "standalone",
  reactCompiler: true,
  experimental: {
    // The stylesheet goes into the page itself instead of a separate file: a first visit on a slow
    // phone no longer waits for one more request (a new connection, on this server) before it can
    // draw anything. The CSS is about 14 KB compressed.
    inlineCss: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "randomuser.me",
      },
    ],
  },
};

export default nextConfig;
