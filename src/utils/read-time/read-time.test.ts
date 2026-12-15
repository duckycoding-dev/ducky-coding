import { describe, expect, it } from 'vitest';

import { estimateReadTime, formatReadTime } from './read-time';

describe('formatReadTime', () => {
  it('uses the compact label by default', () => {
    expect(formatReadTime(5)).toBe('5 min read');
  });

  it('handles a one-minute compact label', () => {
    expect(formatReadTime(1)).toBe('1 min read');
  });

  it('can spell out the unit for visible interface copy', () => {
    expect(formatReadTime(5, 'long')).toBe('5-minute read');
  });
});

describe('estimateReadTime', () => {
  it('returns at least 1 minute for empty or very short content', () => {
    expect(estimateReadTime('')).toBe(1);
    expect(estimateReadTime('Hello world')).toBe(1);
  });

  it('estimates minutes using 200 WPM rounded up', () => {
    const body = Array.from({ length: 450 }, () => 'word').join(' ');
    expect(estimateReadTime(body)).toBe(3);
  });

  it('strips MDX imports, JSX tags, and markdown URLs before counting', () => {
    const mdx = [
      "import Img from './pic.png';",
      'export const meta = {};',
      '<Image src={Img} alt="demo" />',
      'Check [this guide](https://example.com/very/long/url/with/many/parts).',
    ].join('\n');
    expect(estimateReadTime(mdx)).toBe(1);
  });
});
