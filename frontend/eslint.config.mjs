import { FlatCompat } from "@eslint/eslintrc";
import { fileURLToPath } from "url";
import { dirname } from "path";
import reactHooks from "eslint-plugin-react-hooks";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({ baseDirectory: __dirname });

export default [
  // Ignore build, deps
  { ignores: [".next/**", "node_modules/**", "dist/**", "coverage/**"] },

  // Base Next.js rules (web-vitals) + TypeScript + Prettier
  ...compat.extends("next/core-web-vitals", "next/typescript", "prettier"),

  {
    plugins: {
      "react-hooks": reactHooks,
    },

    rules: {
      "@typescript-eslint/no-explicit-any": "off",

      // Strict rules for hooks
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",

      // RSC/Next.js 16 safety rules
      "@next/next/no-server-component": "error",
      "@next/next/no-typed-rsc": "error"
    },
  },
];
