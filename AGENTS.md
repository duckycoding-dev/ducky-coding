# AGENTS.md - Ducky Coding Blog

Personal developer blog and portfolio at [duckycoding.dev](https://duckycoding.dev), built with Astro 7 and deployed on Netlify.

## Validation Commands

Run from the repository root before committing or opening a PR:

- `npm run astro:check` — Astro + TypeScript diagnostics across `.astro` and `.ts` files
- `npm run lint` — ESLint flat config (use `npm run lint:fix` to auto-fix)
- `npm run format:check` — Prettier check (use `npm run format` to format)
- `npm test` — Vitest unit & integration tests (note: `tests/og-output.test.ts` verifies `dist/` from a local build)
- `npm run astro:build:local` — local static build (`dist/`, no environment variables or database required)

## Conventions

### Git Commits

- Do **not** add `Co-Authored-By:` or any AI co-author trailer to commits
- Commit convention: `type(scope): subject` (lowercase, no trailing period)
- Allowed types (enforced by `commitlint.config.js`): `feat`, `fix`, `content`, `chore`, `docs`, `style`, `refactor`, `revert`

### TypeScript

- Strict mode with all checks enabled (see `tsconfig.json`)
- `erasableSyntaxOnly: true` — use `import type` for type-only imports
- `noUncheckedIndexedAccess: true` — indexed access returns `T | undefined`
- Path aliases: `@components/`, `@layouts/`, `@content/`, `@utils/`, `@styles/`, `@assets/`, `@typings/`, `@libs/`, `@data/`

### Formatting & Linting

- **Prettier**: 80 char width, single quotes, trailing commas, 2-space indent
- **ESLint**: flat config, strict TS rules, Astro plugin, max line 80 chars
- Prettier plugins: astro + tailwindcss (auto class sorting)

### Naming

- **file and dir names** — kebab-case; exception: `.astro` component filenames use PascalCase (Astro convention — filename must match the component tag name); their containing directories remain kebab-case
- **constants** — UPPER_SNAKE_CASE for truly fixed values (fixed numbers, fixed strings)
- **functions and variables** — camelCase
- **TS types and interfaces** — PascalCase
- **Zod schemas** — PascalCase, `{TypeName}Schema` when used for type inference

### Code Style & Architecture

- **`undefined` over `null`** — prefer `undefined` for absent values in application code
- **function return types** — always define explicitly, do not rely on inference (except Zod schema factories where widening erases shape inference)
- **promises** — prefer `try/catch/finally` with `await` over `.then()` chaining
- **avoid `!` assertions** — prefer clean typesafe code
- **use `import type`** — whenever importing a type
- **utils vs libs** — `utils/` for generic reusable utilities, `libs/` for wrappers of external libraries
- **No React** — use pure `.astro` components only; provide clear justification if something else is needed
- **prefer discriminated union responses over throws** — validation/parsing layers return `{ success: true, data } | { success: false, error }`, caller handles via `success` field
- **components** — one folder per component under `src/components/<name>/`; domain-agnostic primitives (`Card`, `Link`, `Tag`, `Pagination`) live alongside feature components (`memes`, `search`, `navbar`)
- **props** — minimum viable interface needed; working with Tailwind almost always requires `class`
- **CVA** — use for multi-variant components; prefer `class:list` for 1–2 conditional classes
- **content access** — all content queries go through Astro 7 Content Collections helpers in `src/utils/content/content.ts` (using native `image()` and `reference('topics')`); `/search` is statically prerendered and filters client-side against the build-time `/search-index.json` endpoint
- **mark incomplete components** — `{/* USABLE BUT NOT COMPLETED */}`

### Modern Web Platform & Browser Support

- Prefer native HTML/CSS platform APIs over imperative JS boilerplate (`<form method="GET">`, `<dialog closedby="any">`, Invoker Commands `commandfor`/`command`, `IntersectionObserver`, `overscroll-behavior: contain`, native `@view-transition`, Speculation Rules)
- **Browser Support:** Baseline Widely Available features need no fallback; Newly Available / Limited Availability features are welcome when paired with progressive enhancement or lazy, feature-detected fallbacks (e.g., `src/utils/scripts/modernDialogs.ts`)

## Issue Tracking

Known issues and tech debt are tracked in **`docs/issues/discovered.md`**.

| Prefix | Meaning |
| ------ | ------- |
| `BUG-XXX` | Logic errors, data integrity problems, incorrect behaviour |
| `DEP-XXX` | Dependency version blocks or migration work |
| `CLEANUP-XXX` | Tech debt, dead code, unused config |

Add new issues as they are found. Remove issues entirely once resolved (git history tracks the rest).

## Documentation Conventions

- **draw graphs with mermaid syntax** — never use `\n` inside node labels
- **keep documents concise** — do not add "it used to be X" notes; git history tracks that
- **delete no longer needed docs** — remove completed implementation tracking, etc.

### Document Frontmatter

Every document must open with YAML frontmatter:

```yaml
---
created: YYYY-MM-DD
updated: YYYY-MM-DD
summary: <one-line description>
---
```

### Stable Docs (`docs/stable/`)

Permanent reference — architecture, development guides, features. Organized by topic:

`docs/stable/{architecture,development,deploy,features}/`

Updated in-place as the system evolves (`updated` date bumped on every edit).

### LLM Session Docs (`docs/<topic>/`)

Session artifacts — specs, design docs, research. Kebab-case topic name.

## Reference Docs

- `docs/stable/architecture/` — system diagrams, content flow, DB schema, request flow, theming
- `docs/stable/development/build-flow.md` — build & dev order, DB sync, env vars, local setup
- `docs/stable/development/dependency-status.md` — locked versions, blocked upgrades
- `docs/stable/development/commit-conventions.md` — conventional commits format
- `docs/stable/development/components/` — folder organization, props patterns
- `docs/stable/development/styling/` — mobile-first, theming, colors, markdown styling
- `docs/stable/development/types/` — entity and DB type architecture
- `docs/stable/development/tooling/` — file templates
- `docs/stable/features/` — icons
