# AGENTS.md

Run the quality checks before finishing. Run `vp run build` when changing routing or build configuration.

```bash
vp run generate && vp check --fix && vp test
```

<!--VITE PLUS START-->

## Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at <https://viteplus.dev/guide/>.

### Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->

## Overview

- `app/`: React Router Frontend
  - Since we are using React Compiler, we don't need to write `useMemo`, `uesCallback`, `memo` by myself.
  - See `app/app.css` for TailwindCSS setup.
  - Using Base UI as a headless component library. See base-ui skill for details.
  - Use tailwindcss skill for TailwindCSS v4 advanced features.
- `server/`: Hono Server

### Connecting React Router and Hono

Hono is serving the React Router app by using `createRequestHandler` from `react-router`. See `server/app.ts` for details.

## Keep kg and novel-page-maker alike

The app of [kg](https://github.com/sushichan044/kg) (`internal/frontend`) and this app share `kg-viewer`.

- Before writing logic, messages, or rules for writing, proofreading, or export, look for them in `kg-core` and `kg-viewer`. If both apps need something new, add it there.
- When bumping kg, list in the pull request what changed for the user since the last version, and whether this app now offers it. Optional props such as `onFix` do nothing until they are passed.

## Preferences

### Vitest

- Use `assert` for premise, `expect` for purpose.
- Use `test.extend` for lifecycle.
  - `onCleanup` is useful.
- Use table tests if suitable.
- Use `fs-fixture` for tests needs file setup.
- Use `.node.test.{ts,tsx}` for node runtime tests like testing logic, and use `.browser.test.{ts,tsx}` for browser runtime tests like testing React components.
