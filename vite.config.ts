import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import type { ReactCompilerOptions } from "@vitejs/plugin-react";
import react from "@vitejs/plugin-react";
import Icons from "unplugin-icons/vite";
import devtoolsJson from "vite-plugin-devtools-json";
import type { Plugin } from "vite-plus";
import { defineConfig, lazyPlugins } from "vite-plus";
import { playwright } from "vite-plus/test/browser-playwright";

import { configureLocalNetwork, configureSourcemapPerEnvironment } from "./dev/vite-plugin";

const reactCompiler = (compiler: ReactCompilerOptions): Plugin[] =>
  react({ compiler }).filter((plugin) => plugin.name === "vite:react-compiler");

export default defineConfig((env) => ({
  fmt: {
    ignorePatterns: [".agents/skills/**", ".cloudflare/types/**", "pnpm-lock.yaml"],
    jsdoc: {
      commentLineStrategy: "multiline",
    },
    sortImports: true,
    sortTailwindcss: {
      stylesheet: "./app/app.css",
    },
  },

  lint: {
    ignorePatterns: [
      ".agents/skills/**",

      // No tsconfig `include` lists this file; `.types/*-env.d.ts` only pulls it in via triple-slash references.
      // The type-aware checker therefore checks it in an inferred program without `skipLibCheck` and with the DOM lib.
      // Its Workers globals then clash with DOM and report hundreds of TS2300 "Duplicate identifier" errors.
      ".cloudflare/types/index.d.ts",
    ],
    jsPlugins: ["vite-plus/oxlint-plugin"],
    categories: {
      correctness: "error",
      nursery: "error",
      perf: "error",
      pedantic: "error",
    },
    options: {
      typeAware: true,
      typeCheck: true,
    },
    plugins: [
      // https://oxc.rs/docs/guide/usage/linter/plugins.html#supported-plugins
      // enabled by default
      "eslint",
      "typescript",
      "unicorn",
      "oxc",

      // optional
      "import",
      "node",
      "promise",
      "vitest",
      "react",
      "jsx-a11y",
    ],
    rules: {
      eqeqeq: ["error", "always", { null: "ignore" }],
      "max-lines-per-function": "off",
      "no-inline-comments": "off",

      "typescript/array-type": ["error", { default: "array-simple" }],
      "typescript/consistent-type-assertions": "error",
      "typescript/consistent-type-imports": "error",
      "typescript/no-explicit-any": "error",
      "typescript/no-unnecessary-type-assertion": "error",
      "typescript/no-unnecessary-type-conversion": "error",
      "typescript/non-nullable-type-assertion-style": "error",
      "typescript/only-throw-error": [
        "error",
        {
          allow: [
            { from: "lib", name: "Response" },
            { from: "file", name: "Response" },
            { from: "package", name: "DataWithResponseInit", package: "react-router" },
          ],
        },
      ],
      "typescript/prefer-readonly-parameter-types": "off",

      "unicorn/custom-error-definition": "error",
      "unicorn/switch-case-braces": "error",

      "import/consistent-type-specifier-style": "error",
      "import/max-dependencies": "off",

      "node/no-path-concat": "error",

      "vite-plus/prefer-vite-plus-imports": "error",
    },
    overrides: [
      {
        // Browser: React app and browser tests.
        files: ["app/**", "test/**", "**/*.browser.test.{ts,tsx}"],
        env: { browser: true },
      },
      {
        // Cloudflare Workers: Hono server, shared code and React Router SSR-only modules.
        // oxlint has no Workers env (`worker` means Web Workers), so use the common subset.
        // Workers-specific globals are covered by `.cloudflare/types` via the type checker.
        files: ["server/**", "app/**/*.server.*", "app/**/.server/**"],
        env: { browser: false, "shared-node-browser": true },
      },
      {
        // Node: tooling, config files and node tests.
        files: ["dev/**", "*.config.ts", "**/*.node.test.{ts,tsx}"],
        env: { browser: false, node: true },
      },
      {
        files: ["**/*.test.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
        rules: {
          // Vitest fixtures require an object-destructuring first parameter; allow `({}, use) => {}`.
          "no-empty-pattern": ["error", { allowObjectPatternsAsParameters: true }],
        },
      },
    ],
  },

  worker: { format: "es" },
  optimizeDeps: {
    // Keep the kg font URLs and HarfBuzz WASM relative to their original modules.
    exclude: ["@sushichan044/kg-core", "@sushichan044/kg-viewer", "harfbuzzjs"],
    include: [
      "@base-ui/react/menu",
      "@base-ui/react/tooltip",
      // Workaround for kg-core 0.15.0: it is excluded above, so convert the CommonJS modules it imports.
      // Remove these two entries and the kg-core exclusion after upgrading to a release that fixes this.
      "@sushichan044/kg-core > hyphen",
      "@sushichan044/kg-core > hyphen/patterns/en-us.js",
      "@sushichan044/kg-viewer/tiptap",
      "@tiptap/react",
      "@tiptap/starter-kit",
      "@zumer/snapdom",
      "fflate",
      "react",
      "react/compiler-runtime",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "react-dom",
      "react-dom/client",
    ],
  },

  plugins: lazyPlugins(() => [
    configureLocalNetwork(),
    configureSourcemapPerEnvironment({
      ssr: {
        build: "hidden",
        serve: true,
      },
    }),

    env.mode !== "test" && cloudflare({ viteEnvironment: { name: "ssr" } }),
    env.mode !== "test" && reactRouter(),
    reactCompiler({
      panicThreshold: env.command === "build" ? "critical_errors" : "none",
    }),

    Icons({
      compiler: "jsx",
      jsx: "react",
    }),
    devtoolsJson(),
    tailwindcss(),
  ]),

  test: {
    passWithNoTests: true,
    projects: [
      {
        test: {
          environment: "node",
          include: ["**/*.node.test.{ts,tsx}"],
          name: "node",
        },
      },
      {
        test: {
          browser: {
            enabled: true,
            headless: true,
            // https://vitest.dev/guide/browser/playwright
            instances: [{ browser: "chromium" }],
            provider: playwright(),
          },
          include: ["**/*.browser.test.{ts,tsx}"],
          name: "browser",
          setupFiles: ["./test/setup-react-browser.ts"],
        },
      },
    ],
  },

  run: {
    tasks: {
      dev: {
        command: ["cf dev"],
        dependsOn: ["generate"],
      },

      build: {
        command: "cf build",
        dependsOn: ["generate"],
      },

      generate: {
        command: ["echo 'generate completed'"],
        dependsOn: ["generate:types"],
      },

      "generate:types": {
        command: ["cf workers types", "react-router typegen"],
      },
    },
  },
}));
