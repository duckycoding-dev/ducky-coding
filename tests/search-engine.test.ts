import { describe, expect, it } from 'vitest';

import {
  executeSearch,
  type SearchIndex,
  stripMarkdownForSearch,
} from '../src/utils/search/search-engine.ts';
import type { SearchParams } from '../src/utils/search/search-params.ts';

const FIXTURE_INDEX: SearchIndex = {
  posts: [
    {
      slug: 'avoid-self-referencing-links',
      title: 'How I avoid self-referencing links',
      summary: 'Prevent self-referencing links for accessibility.',
      searchableBody: 'Screen readers and keyboard users benefit from clarity.',
      author: 'DuckyCoding',
      authorLabel: null,
      topicTitle: 'HTML',
      tags: ['a18y', 'HTML', 'Web Development'],
      visibleTags: ['a18y', 'HTML'],
      hiddenTags: ['Web Development'],
      hiddenTagsLabel: '1 more tag: Web Development',
      publishedAt: Date.UTC(2025, 5, 10),
      publicationDateIso: '2025-06-10T00:00:00.000Z',
      publicationDateLabel: '10 Jun 2025',
      readTimeLabel: '5-minute read',
      bannerSrc: '/_astro/a.avif',
      bannerSrcSet: '/_astro/a.avif 600w',
      bannerWidth: 600,
      bannerHeight: 338,
      bannerAlt: 'Banner A',
    },
    {
      slug: 'welcome-to-duckycoding',
      title: 'Welcome to DuckyCoding',
      summary: 'Built with Astro 7 and TailwindCSS.',
      searchableBody: 'Static content collections make builds 100% fast.',
      author: 'DuckyCoding',
      authorLabel: null,
      topicTitle: 'Astro',
      tags: ['Astro', 'Blog', 'TailwindCSS'],
      visibleTags: ['Astro', 'Blog'],
      hiddenTags: ['TailwindCSS'],
      hiddenTagsLabel: '1 more tag: TailwindCSS',
      publishedAt: Date.UTC(2025, 5, 4),
      publicationDateIso: '2025-06-04T00:00:00.000Z',
      publicationDateLabel: '4 Jun 2025',
      readTimeLabel: '4-minute read',
      bannerSrc: '/_astro/b.avif',
      bannerSrcSet: '/_astro/b.avif 600w',
      bannerWidth: 600,
      bannerHeight: 338,
      bannerAlt: 'Banner B',
    },
  ],
  memes: [
    {
      slug: 'new-framework',
      title: 'Web developers hearing about a new framework',
      author: 'DuckyCoding',
      createdAt: Date.UTC(2025, 5, 8),
      tags: ['Frameworks', 'Web developers'],
      searchableBody: 'Best thing since sliced bread!',
      imageSrc: '/_astro/m1.avif',
      imageSrcSet: '/_astro/m1.avif 600w',
      imageWidth: 600,
      imageHeight: 600,
      imageAlt: 'Meme 1',
    },
  ],
};

const params = (overrides: Partial<SearchParams> = {}): SearchParams => ({
  type: 'all',
  page: 1,
  pageSize: 20,
  ...overrides,
});

describe('executeSearch', () => {
  it('returns all posts and memes with default params', () => {
    const res = executeSearch(FIXTURE_INDEX, params());
    expect(res.totalPosts).toBe(2);
    expect(res.totalMemes).toBe(1);
    expect(res.posts).toHaveLength(2);
    expect(res.memes).toHaveLength(1);
  });

  it('matches multi-word queries across title, summary, and body', () => {
    const res = executeSearch(
      FIXTURE_INDEX,
      params({ q: 'astro collections' }),
    );
    expect(res.posts.map((p) => p.slug)).toEqual(['welcome-to-duckycoding']);
    expect(res.memes).toHaveLength(0);
  });

  it('treats literal percent and underscore characters safely', () => {
    const res = executeSearch(FIXTURE_INDEX, params({ q: '100%' }));
    expect(res.posts.map((p) => p.slug)).toEqual(['welcome-to-duckycoding']);
  });

  it('filters by topic and omits memes in all mode when topic is active', () => {
    const res = executeSearch(FIXTURE_INDEX, params({ topics: ['HTML'] }));
    expect(res.posts.map((p) => p.slug)).toEqual([
      'avoid-self-referencing-links',
    ]);
    expect(res.totalMemes).toBe(0);
    expect(res.memes).toHaveLength(0);
  });

  it('filters by tags case-insensitively across posts and memes', () => {
    const res = executeSearch(
      FIXTURE_INDEX,
      params({ tags: ['a18y', 'frameworks'] }),
    );
    expect(res.posts.map((p) => p.slug)).toEqual([
      'avoid-self-referencing-links',
    ]);
    expect(res.memes.map((m) => m.slug)).toEqual(['new-framework']);
  });

  it('respects type=post and type=meme', () => {
    const postOnly = executeSearch(FIXTURE_INDEX, params({ type: 'post' }));
    expect(postOnly.totalPosts).toBe(2);
    expect(postOnly.totalMemes).toBe(0);

    const memeOnly = executeSearch(FIXTURE_INDEX, params({ type: 'meme' }));
    expect(memeOnly.totalPosts).toBe(0);
    expect(memeOnly.totalMemes).toBe(1);
  });

  it('paginates results and reports totals accurately', () => {
    const page1 = executeSearch(
      FIXTURE_INDEX,
      params({ type: 'post', page: 1, pageSize: 1 }),
    );
    expect(page1.totalPosts).toBe(2);
    expect(page1.posts.map((p) => p.slug)).toEqual([
      'avoid-self-referencing-links',
    ]);

    const page2 = executeSearch(
      FIXTURE_INDEX,
      params({ type: 'post', page: 2, pageSize: 1 }),
    );
    expect(page2.totalPosts).toBe(2);
    expect(page2.posts.map((p) => p.slug)).toEqual(['welcome-to-duckycoding']);
  });
});

describe('stripMarkdownForSearch', () => {
  it('strips links, images, formatting, and code fence markers cleanly', () => {
    const md =
      '## Hello **World**\n![Alt text](./img.png)\nCheck [Astro](https://astro.build)!\n```ts\nconst x = 1;\n```';
    expect(stripMarkdownForSearch(md)).toBe(
      'Hello World Alt text Check Astro! const x = 1;',
    );
  });
});
