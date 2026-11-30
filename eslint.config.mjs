import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  // Full document navigation keeps the export independent of RSC prefetch routing.
  { files: ["src/**/*.tsx"], rules: { "@next/next/no-html-link-for-pages": "off" } },
  globalIgnores([".next/**", "out/**", ".private/**", "reference/**", "test-results/**", "playwright-report/**", "next-env.d.ts"]),
]);
