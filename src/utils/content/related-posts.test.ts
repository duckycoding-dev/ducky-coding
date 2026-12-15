import { describe, expect, it } from 'vitest';

import {
  type RelatedPostCandidate,
  selectRelatedPosts,
} from './related-posts.ts';

const POSTS: RelatedPostCandidate[] = [
  {
    slug: 'post-html-a',
    title: 'HTML A',
    topicId: 'html',
    tags: ['HTML', 'a18y', 'Web Development'],
    publishedAtMs: Date.UTC(2025, 5, 10),
  },
  {
    slug: 'post-html-b',
    title: 'HTML B',
    topicId: 'html',
    tags: ['HTML', 'Responsive', 'Web Development'],
    publishedAtMs: Date.UTC(2025, 5, 6),
  },
  {
    slug: 'post-astro',
    title: 'Astro Intro',
    topicId: 'astro',
    tags: ['Astro', 'Web Development'],
    publishedAtMs: Date.UTC(2025, 5, 4),
  },
  {
    slug: 'post-css',
    title: 'CSS Grid',
    topicId: 'css',
    tags: ['CSS', 'Responsive'],
    publishedAtMs: Date.UTC(2025, 5, 12),
  },
];

describe('selectRelatedPosts', () => {
  it('excludes the current post and ranks same-topic + shared tags first', () => {
    const current = POSTS[0];
    if (!current) throw new Error('missing fixture');

    const related = selectRelatedPosts(current, POSTS, 2);

    expect(related.map((p) => p.slug)).toEqual(['post-html-b', 'post-astro']);
  });

  it('honors manually curated frontmatter relatedPosts before automatic scoring', () => {
    const base = POSTS[0];
    if (!base) throw new Error('missing fixture');
    const current: RelatedPostCandidate = {
      ...base,
      manualRelatedSlugs: ['post-css'],
    };

    const related = selectRelatedPosts(current, POSTS, 2);

    expect(related.map((p) => p.slug)).toEqual(['post-css', 'post-html-b']);
  });

  it('ignores invalid, duplicate, or self-referencing manual slugs', () => {
    const base = POSTS[0];
    if (!base) throw new Error('missing fixture');
    const current: RelatedPostCandidate = {
      ...base,
      manualRelatedSlugs: [
        'post-html-a',
        'non-existent',
        'post-astro',
        'post-astro',
      ],
    };

    const related = selectRelatedPosts(current, POSTS, 2);

    expect(related.map((p) => p.slug)).toEqual(['post-astro', 'post-html-b']);
  });

  it('falls back to newest posts when no topic or tags overlap', () => {
    const isolated: RelatedPostCandidate = {
      slug: 'post-rust',
      title: 'Rust CLI',
      topicId: 'rust',
      tags: ['Rust'],
      publishedAtMs: Date.UTC(2025, 5, 1),
    };

    const related = selectRelatedPosts(isolated, [...POSTS, isolated], 2);

    expect(related.map((p) => p.slug)).toEqual(['post-css', 'post-html-a']);
  });
});
