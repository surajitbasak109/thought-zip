import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores(["dist/", "release/", "playwright-report/", "test-results/"]),
  ...tseslint.configs.recommended,
);
