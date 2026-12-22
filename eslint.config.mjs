import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  { ignores: [".next/**", "node_modules/**", "docs/**", "art/**", "next-env.d.ts", "test-results/**", "playwright-report/**"] },
  ...next, ...ts,
  // Images are already sized WebP files made by scripts/images.mjs, so the image optimiser has nothing to add.
  { rules: { "@next/next/no-img-element": "off" } },
];
export default config;
