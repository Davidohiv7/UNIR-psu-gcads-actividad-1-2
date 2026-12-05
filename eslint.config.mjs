import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    // Capas (docs/arquitectura.md): ni domain/ ni ui/ pueden importar código de servidor.
    files: [
      "src/modules/*/domain/**",
      "src/modules/*/ui/**",
      "src/shared/ui/**",
      "src/shared/lib/**",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/modules/*/server/*", "@/shared/server/*", "@/shared/server/**"],
              message: "Esta capa no puede importar código de servidor (ver docs/arquitectura.md).",
            },
          ],
        },
      ],
    },
  },
  // Desactiva las reglas de estilo que entran en conflicto con Prettier. Debe ir al final.
  prettier,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "src/generated/**",
    "tests/reports/**",
    "test-results/**",
  ]),
]);

export default eslintConfig;
