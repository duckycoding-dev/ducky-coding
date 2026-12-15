---
created: 2026-04-01
updated: 2026-12-15
summary: Active issue and tech debt tracker
---

# Discovered Issues

Problems found during development, audits, or deploys. Each issue has a unique ID
**Severity scale:** `critical` → `high` → `medium` → `low`

---

## Dependency Migrations

### DEP-002 — schema-dts pinned at 1.1.5 by astro-seo-schema

**Severity:** low
**Status:** accepted — not worth acting on

`astro-seo-schema` declares `peerDependencies: { "schema-dts": "^1.1.0" }` in
both `6.0.0` and `7.0.0`, so the Astro 7 major does not lift this.

Deliberately accepted rather than worked around: `schema-dts` ships types only
— no runtime code, no advisory, no build impact — and `2.0.0` brings nothing
but newer Schema.org typings. The cost of the pin is zero.

The escape hatch, if a future need justifies it: `astro-seo-schema` is used at
exactly one site (`src/layouts/base-head/BaseHead.astro`) and is ~15 lines — a
`<script type="application/ld+json">` plus a `JSON.stringify` replacer that
entity-escapes string values to prevent `</script>` breakout. All the graph
building already lives in `src/utils/json-ld/`, so inlining it would free
`schema-dts` entirely.

**Affected files:** `package.json`

---

## Cleanup

### CLEANUP-005 — Netlify `NODE_VERSION` overrides and contradicts `.nvmrc`

**Severity:** low
**Status:** open — needs a decision

`.nvmrc` pins `v24.19.0` (the current Node LTS), but the Netlify site defines a
`NODE_VERSION` environment variable set to `24.1.0`, and that variable takes
precedence over `.nvmrc`. Production therefore builds on a different Node patch
than local and CI, and the pin is invisible from the repo — the same trap as
the deploy topology, which also lives only in the Netlify UI.

Both satisfy Astro 7's `>=22.12.0` requirement, so nothing is broken today.

Fix by deleting the `NODE_VERSION` variable (`netlify env:unset NODE_VERSION`)
so `.nvmrc` becomes the single source of truth, or by keeping it and updating
it in lockstep on every `.nvmrc` bump.

**Affected files:** `.nvmrc`, Netlify site environment variables

---

### CLEANUP-006 — the path alias map is defined in three places

**Severity:** low
**Status:** open — accepted for now

The same aliases are declared in `tsconfig.json` (`paths`, for TypeScript),
`vitest.config.ts` (`resolve.alias`, for tests) and `astro.config.mjs`
(`vite.resolve.alias`, for `@styles` only, so Tailwind's `@reference` resolves
under Vite 8). Nothing enforces that the three agree; a new alias added to one
silently fails in the others.

Fixable by defining the map once — a plain `.ts`/`.mjs` module exporting the
pairs — and deriving all three from it. Deliberately not done during the Astro
7 upgrade to keep that change reviewable.

**Affected files:** `tsconfig.json`, `vitest.config.ts`, `astro.config.mjs`

---

### CLEANUP-008 — production sourcemaps are emitted

**Severity:** low
**Status:** open — needs a decision, not a fix

`astro.config.mjs` sets `vite.build.sourcemap: true`, so `dist` carries `.map`
files alongside compiled client scripts.

**No measurable performance cost** — browsers request a `.map` only when devtools
is open, so no visitor downloads them. The only real question is whether the
unminified source should be readable in production. Deliberately recorded as a
decision rather than a defect: leaving it on is a legitimate choice for a
personal blog whose source is public on GitHub anyway.

**Affected files:** `astro.config.mjs`

---

### CLEANUP-010 — `dist` emits originals nothing references

**Severity:** low
**Status:** open

`dist/_astro/` contains the full-size source PNGs (`image-srcset-and-sizes-attributes`
2.1 MB, `welcome-to-duckycoding` 2.1 MB, `avoid-self-referencing-links` 484 KB)
even though no HTML, RSS or JSON-LD output references them. Astro emits an
original for every imported asset regardless of references.

**No user-facing cost** — nothing requests these files, so no visitor downloads
them. It affects deploy upload size only. Recorded because it was initially
mistaken for a page-weight problem during the OG card work; it is not one.

The two `.mp4` files in the same directory (8.6 MB combined) are **not** part of
this — they are legitimately referenced by the srcset post, and `<video controls>`
without `preload` fetches metadata only.

**Affected files:** build output

---