import { describe, expect, it } from 'vitest';

import {
  parseSearchParams,
  parseUrlSearchParams,
} from '../src/utils/search/search-params.ts';

describe('parseSearchParams', () => {
  it('applies defaults when nothing is provided', () => {
    const result = parseSearchParams({});

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        type: 'all',
        page: 1,
        pageSize: 20,
      });
    }
  });

  it('leaves q, tags and topics undefined when absent', () => {
    const result = parseSearchParams({});

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.q).toBeUndefined();
      expect(result.data.tags).toBeUndefined();
      expect(result.data.topics).toBeUndefined();
    }
  });

  it('splits a comma list and drops empty segments', () => {
    const result = parseSearchParams({ tags: 'a,,b' });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.tags).toEqual(['a', 'b']);
    }
  });

  it('splits topics the same way as tags', () => {
    const result = parseSearchParams({ topics: 'astro,,html' });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.topics).toEqual(['astro', 'html']);
    }
  });

  it('rejects an empty tags string', () => {
    expect(parseSearchParams({ tags: '' }).success).toBe(false);
  });

  it('rejects a tags string of only separators', () => {
    expect(parseSearchParams({ tags: ',,' }).success).toBe(false);
  });

  it('rejects an empty q', () => {
    expect(parseSearchParams({ q: '' }).success).toBe(false);
  });

  it('rejects an unknown type', () => {
    expect(parseSearchParams({ type: 'bogus' }).success).toBe(false);
  });

  it.each(['post', 'meme', 'all'] as const)('accepts type=%s', (type) => {
    const result = parseSearchParams({ type });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.type).toBe(type);
    }
  });

  it('coerces a numeric page string', () => {
    const result = parseSearchParams({ page: '3' });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(3);
    }
  });

  it('rejects page=0', () => {
    expect(parseSearchParams({ page: '0' }).success).toBe(false);
  });

  it('rejects a non-integer page', () => {
    expect(parseSearchParams({ page: '1.5' }).success).toBe(false);
  });

  it('accepts pageSize at the 100 boundary', () => {
    const result = parseSearchParams({ pageSize: '100' });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.pageSize).toBe(100);
    }
  });

  it('fails rather than clamping when pageSize exceeds 100', () => {
    expect(parseSearchParams({ pageSize: '101' }).success).toBe(false);
  });
});

describe('parseUrlSearchParams', () => {
  it('merges repeated and comma-separated tags and topics', () => {
    const urlParams = new URLSearchParams(
      'q=astro&tags=HTML,CSS&tags=HTML&topics=Astro&type=post&page=2&pageSize=10',
    );
    const result = parseUrlSearchParams(urlParams);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        q: 'astro',
        tags: ['HTML', 'CSS'],
        topics: ['Astro'],
        type: 'post',
        page: 2,
        pageSize: 10,
      });
    }
  });

  it('ignores whitespace-only q params', () => {
    const result = parseUrlSearchParams(new URLSearchParams('q=%20%20'));
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.q).toBeUndefined();
    }
  });
});
