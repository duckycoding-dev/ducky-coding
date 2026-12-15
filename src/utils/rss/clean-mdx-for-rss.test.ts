import { describe, expect, it } from 'vitest';

import { cleanMdxForRss } from './clean-mdx-for-rss';

describe('cleanMdxForRss', () => {
  it('strips top-level MDX import statements and self-closing JSX media tags', () => {
    const input = [
      "import firefoxVideo from '../../assets/videos/firefox_srcset_test.mp4';",
      "import { Image } from 'astro:assets';",
      '',
      '## Heading',
      '',
      'Hello world.',
      '',
      "  <Image src={desktopNavbar} alt='Navbar' />",
      "  <video controls src={firefoxVideo} alt='Demo' />",
      '',
      'End.',
    ].join('\n');

    expect(cleanMdxForRss(input)).toBe(
      ['## Heading', '', 'Hello world.', '', '', 'End.'].join('\n'),
    );
  });

  it('preserves import statements and JSX examples inside fenced code blocks', () => {
    const input = [
      "import foo from './foo';",
      '',
      '```tsx',
      "import { Image } from 'astro:assets';",
      '<Image src={foo} alt="Example" />',
      '```',
    ].join('\n');

    expect(cleanMdxForRss(input)).toBe(
      [
        '```tsx',
        "import { Image } from 'astro:assets';",
        '<Image src={foo} alt="Example" />',
        '```',
      ].join('\n'),
    );
  });
});
