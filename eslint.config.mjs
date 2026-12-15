import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Modul CRM: aturan lint dari repo Andima-CRM (eslint.config.mjs) hanya untuk file CRM.
  {
    files: ["app/crm/**", "app/api/crm/**", "modules/crm/**"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "prefer-const": "warn",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/immutability": "off",
      "react-hooks/purity": "off",
    },
  },
  // Modul CCR: aturan lint dari repo Andima-CCR (eslint.config.mjs) hanya untuk file CCR.
  {
    files: ["app/ccr/**", "app/api/ccr/**", "modules/ccr/**"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "react-hooks/set-state-in-effect": "off",
      "@typescript-eslint/no-unused-vars": "warn",
      "@next/next/no-img-element": "warn",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "lib/generated/prisma/**",
    "modules/ccr/generated/**",
    // Cache build Next yang disisihkan karena rusak (disk NTFS), lihat .gitignore.
    ".next-rusak-ntfs*/**",
  ]),
]);

export default eslintConfig;
