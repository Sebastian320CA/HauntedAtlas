import type { NextConfig } from "next";
import { spawnSync } from "node:child_process";

// The OCR, PDF and map workers are copied from node_modules into public/ before
// the app runs. `npm run dev` and `npm run build` already do it (predev/prebuild);
// doing it here as well means `npx next dev` and other ways of starting the app
// work too. The script only copies files that are missing or changed.
spawnSync(process.execPath, ["scripts/copy-vendor-assets.mjs"], { stdio: "ignore" });

// Static export: the whole app runs in the browser, so hosting is free and
// judges can use it until the end of the judging period.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  // In development, Next.js 16 blocks its own scripts when the page is opened
  // from any address other than "localhost" (for example 127.0.0.1, or a phone
  // on the same Wi-Fi). The page then looks fine but nothing responds. These are
  // loopback and private-network addresses only; this setting has no effect on
  // the production build.
  allowedDevOrigins: [
    "127.0.0.1",
    "0.0.0.0",
    "[::1]",
    "192.168.*.*",
    "10.*.*.*",
    ...Array.from({ length: 16 }, (_, i) => `172.${16 + i}.*.*`),
    "169.254.*.*",
    "*.local",
  ],
};

export default nextConfig;
