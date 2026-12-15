import type { APIRoute, ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import rss from '@astrojs/rss';
import MarkdownIt from 'markdown-it';
import sanitizeHtml from 'sanitize-html';
import sharp from 'sharp';

import { getPublishedPosts } from '@utils/content/content';
import { WEBSITE_ROOT } from '@utils/globals';
import { cleanMdxForRss } from '@utils/rss/clean-mdx-for-rss';

const parser = new MarkdownIt();

/** Width of the optimised banner used as the RSS enclosure. */
const RSS_ENCLOSURE_WIDTH = 1200;

export const GET: APIRoute = async (context) => {
  const publishedPosts = await getPublishedPosts();

  const processedPosts = await Promise.all(
    publishedPosts.map(async ({ entry, slug, publishedAtMs }) => {
      const bannerImage = entry.data.bannerImage;

      // The enclosure must not reference `bannerImage.src`: that is the
      // original asset, and referencing it makes Astro emit the full-size
      // source file — megabytes shipped purely for a feed URL.
      let enclosureImage: {
        src: string;
        length: number;
        format: 'webp';
      } | null = null;

      if (bannerImage) {
        const optimised = await getImage({
          src: bannerImage,
          width: RSS_ENCLOSURE_WIDTH,
          format: 'webp',
        });

        let byteLength = 0;
        const sourcePath = (bannerImage as ImageMetadata & { fsPath?: string })
          .fsPath;
        if (sourcePath) {
          try {
            const buffer = await sharp(sourcePath)
              .resize({ width: RSS_ENCLOSURE_WIDTH, withoutEnlargement: true })
              .webp()
              .toBuffer();
            byteLength = buffer.byteLength;
          } catch (err) {
            console.warn(
              `Could not compute RSS enclosure byte length for ${sourcePath}`,
              err,
            );
          }
        }

        enclosureImage = {
          src: optimised.src,
          length: byteLength,
          format: 'webp',
        };
      }

      return {
        slug,
        entry,
        publishedAtMs,
        enclosureImage,
      };
    }),
  );

  const siteOrigin = context.site ?? WEBSITE_ROOT;

  return rss({
    title: "DuckyCoding's blog",
    description:
      'Web development blog featuring tutorials, guides, and insights about modern web technologies, brought to you by DuckyCoding.',
    site: new URL('blog/', siteOrigin).href,
    items: processedPosts.map(
      ({ slug, entry, publishedAtMs, enclosureImage }) => ({
        author: entry.data.author,
        categories: entry.data.tags,
        customData: `<language>${entry.data.language}</language>`,
        commentsUrl: undefined,
        source: undefined,
        title: entry.data.title,
        enclosure: enclosureImage
          ? {
              length: enclosureImage.length,
              type: `image/${enclosureImage.format}`,
              url: new URL(enclosureImage.src, siteOrigin).href,
            }
          : undefined,
        pubDate: new Date(publishedAtMs),
        description: entry.data.summary,
        link: `/posts/${slug}/`,
        content: sanitizeHtml(
          parser.render(cleanMdxForRss(entry.body ?? entry.data.summary)),
          {
            allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img']),
          },
        ),
      }),
    ),
  });
};
