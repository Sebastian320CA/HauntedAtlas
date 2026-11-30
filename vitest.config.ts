import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// `npm test` runs the fast suite. `npm run test:ocr` (E2E=1) adds the slow
// end-to-end OCR test on the sample pages.
const e2e = process.env.E2E === "1";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: e2e ? ["src/**/*.e2e.test.ts"] : ["src/**/*.test.ts"],
    exclude: e2e ? [] : ["src/**/*.e2e.test.ts", "node_modules/**"],
  },
});
