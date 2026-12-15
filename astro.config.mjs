import { defineConfig, fontProviders } from 'astro/config';
import icon from 'astro-icon';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

// https://astro.build/config
export default defineConfig({
  site: 'https://duckycoding.dev',
  publicDir: './public',
  srcDir: './src',
  outDir: './dist',
  base: '/',
  trailingSlash: 'ignore',
  compressHTML: true,
  scopedStyleStrategy: 'attribute',
  build: {
    format: 'directory',
    assets: '_astro',
    redirects: true,
    inlineStylesheets: 'auto',
  },
  server: ({ command }) => ({
    port: command === 'dev' ? 4321 : 1234,
    open: false,
    headers: {},
  }),
  devToolbar: {
    enabled: false,
  },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
  image: {
    service: {
      entrypoint: 'astro/assets/services/sharp',
      config: {
        limitInputPixels: false,
      },
    },
    domains: [],
    remotePatterns: [],
  },
  markdown: {
    syntaxHighlight: 'shiki',
    shikiConfig: {
      theme: 'github-dark-high-contrast',
      wrap: null,
    },
  },
  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
    fallback: {},
    routing: {
      prefixDefaultLocale: false,
    },
  },
  vite: {
    // `@reference` is a Tailwind v4 directive, resolved by @tailwindcss/vite —
    // not by Astro or by Vite's own CSS @import handling. On Astro 7 + Vite 8
    // it does not resolve tsconfig "paths" aliases without this entry.
    // Keep in sync with "paths" in tsconfig.json and the alias map in
    // vitest.config.ts — see CLEANUP-006.
    resolve: {
      alias: {
        '@styles': fileURLToPath(new URL('./src/styles', import.meta.url)),
      },
    },
    css: {
      devSourcemap: true,
    },
    build: {
      sourcemap: true,
    },
    plugins: [tailwindcss()],
  },
  integrations: [
    mdx(),
    sitemap({
      filter: (page) =>
        !page.endsWith('/search/') && !page.endsWith('/search'),
    }),
    icon(),
  ],
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Inter',
      cssVariable: '--font-inter',
      weights: ['100 900'],
      styles: ['normal', 'italic'],
    },
  ],
  experimental: {
    contentIntellisense: true,
  },
});
