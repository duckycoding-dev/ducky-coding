---
created: 2026-04-01
updated: 2026-12-15
summary: Pure-static Astro 7 build and dev flow, content collections, and local setup
---

# Build & Dev Flow

## Quick Summary

```mermaid
flowchart TD
    subgraph DEV["Development (npm run astro:dev)"]
        D1["Astro dev server starts on :4321"]
        D2["Content Collections synced from src/content/"]
        D3["/search-index.json served on demand"]
        D1 --> D2 --> D3
    end

    subgraph BUILD["Production Build (npm run astro:build)"]
        B1["astro check (TS + Astro diagnostics)"]
        B2["Content Collections validated via Zod + image() + reference()"]
        B3["Static pages, OG PNGs, RSS, sitemap & /search-index.json emitted to dist/"]
        B4["Netlify deploys dist/ directly to CDN (zero SSR functions)"]
        B1 --> B2 --> B3 --> B4
    end
```

## Architecture Overview

The site is a **100% static Astro 7** application deployed on Netlify (`publish = "dist"`):

- **Content source of truth:** `src/content/{posts,topics,memes}` loaded via Astro 7 `glob()` Content Collections in `src/content.config.ts`.
- **Type-safe assets & relations:** Schemas use Astro's native `image()` helper (validated and optimised at build time) and `reference('topics')` for post-to-topic relations.
- **Query helpers:** Shared sorting, enrichment, and tag normalization live in `src/utils/content/content.ts`.
- **Static search:** `src/pages/search-index.json.ts` emits a compact build-time JSON index with optimised AVIF thumbnails. `src/pages/search.astro` prerenders page 1 statically and progressively hydrates client-side filtering via `src/utils/scripts/staticSearch.ts`.
- **OG cards & RSS:** `src/pages/og/[...route].png.ts` and `src/pages/rss.xml.ts` run strictly at build time.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run astro:dev` | Start local dev server on `http://localhost:4321` |
| `npm run astro:check` | Run Astro + TypeScript diagnostics |
| `npm run astro:build` | Type-check and build production static output to `dist/` |
| `npm run astro:build:local` | Build static output to `dist/` in development mode |
| `npm run astro:preview` | Preview the built `dist/` bundle locally on `:1234` |
| `npm run lint` | Run ESLint flat config (`npm run lint:fix` to auto-fix) |
| `npm run format:check` | Verify Prettier formatting (`npm run format` to write) |
| `npm test` | Run Vitest suite (run a build first so `tests/og-output.test.ts` can verify `dist/`) |

## Environment Variables

No environment variables or external database credentials are required to build or deploy the site. Site origin is configured once via `site` in `astro.config.mjs`.

Optional build-time variable:

- `PUBLIC_CF_WEB_ANALYTICS_TOKEN` — when set in Netlify's **Production** scope, injects the cookie-free Cloudflare Web Analytics beacon into `<head>` (automatically omitted on local dev and Deploy Previews).
