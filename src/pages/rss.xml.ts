import type { APIRoute } from 'astro';
import { getImage } from 'astro:assets';
import { getCollection } from 'astro:content';
import rss from '@astrojs/rss';
import MarkdownIt from 'markdown-it';
import path from 'node:path';
import sanitizeHtml from 'sanitize-html';
import sharp from 'sharp';

import { WEBSITE_ROOT } from '@utils/globals';
import { matchImageFromGlobImport } from '@utils/images/images';
import { serverLogger } from '@utils/logs/logger';
import { cleanMdxForRss } from '@utils/rss/clean-mdx-for-rss';
import { PostsService } from '../db/features/posts/posts.service';

const parser = new MarkdownIt();

/** Width of the optimised banner used as the RSS enclosure. */
const RSS_ENCLOSURE_WIDTH = 1200;

export const GET: APIRoute = async (context) => {
  const postsCollection = await getCollection('posts');
  const images = import.meta.glob<{ default: ImageMetadata }>(
    `/src/assets/images/**/*.{jpeg,jpg,png,gif,webp,svg}`,
  );

  const postsWithBannerImage = await PostsService.getPostsWithBannerBySlugs(
    postsCollection
      .filter((post) => post.data.status === 'published')
      .map((post) => post.id),
  );

  const processedPosts = (
    await Promise.all(
      postsWithBannerImage.map(async ({ post }) => {
        let processedImage: ImageMetadata | undefined;
        const imageToFindPath = post.bannerImagePath ?? '';
        if (imageToFindPath) {
          processedImage = await matchImageFromGlobImport(
            images,
            imageToFindPath,
            serverLogger,
          );
        }

        const postTags =
          postsCollection.find((p) => p.id === post.slug)?.data?.tags ?? [];

        // The enclosure must not reference `processedImage.src`: that is the
        // original asset, and referencing it makes Astro emit the full-size
        // source file — megabytes shipped purely for a feed URL.
        let enclosureImage: {
          src: string;
          length: number;
          format: 'webp';
        } | null = null;

        if (processedImage) {
          const optimised = await getImage({
            src: processedImage,
            width: RSS_ENCLOSURE_WIDTH,
            format: 'webp',
          });

          let byteLength = 0;
          try {
            const sourcePath = path.join(
              process.cwd(),
              'src/assets/images',
              imageToFindPath,
            );
            const buffer = await sharp(sourcePath)
              .resize({ width: RSS_ENCLOSURE_WIDTH, withoutEnlargement: true })
              .webp()
              .toBuffer();
            byteLength = buffer.byteLength;
          } catch (err) {
            serverLogger.warn(
              `Could not compute RSS enclosure byte length for ${imageToFindPath}`,
              err,
            );
          }

          enclosureImage = {
            src: optimised.src,
            length: byteLength,
            format: 'webp',
          };
        }

        return {
          ...post,
          processedBannerImage: enclosureImage,
          tags: postTags,
        };
      }),
    )
  ).sort(
    (a, b) => (b.publishedAt ?? b.createdAt) - (a.publishedAt ?? a.createdAt),
  );

  const siteOrigin = context.site ?? WEBSITE_ROOT;

  return rss({
    title: "DuckyCoding's blog",
    description:
      'Web development blog featuring tutorials, guides, and insights about modern web technologies, brought to you by DuckyCoding.',
    site: new URL('blog/', siteOrigin).href,
    items: processedPosts.map((post) => ({
      author: post.author,
      categories: post.tags,
      customData: `<language>${post.language}</language>`,
      commentsUrl: undefined,
      source: undefined,
      title: post.title,
      enclosure: post.processedBannerImage
        ? {
            length: post.processedBannerImage.length,
            type: `image/${post.processedBannerImage.format}`,
            url: new URL(post.processedBannerImage.src, siteOrigin).href,
          }
        : undefined,
      pubDate: new Date(post.publishedAt ?? post.createdAt),
      description: post.summary,
      link: `/posts/${post.slug}/`,
      content: sanitizeHtml(parser.render(cleanMdxForRss(post.content)), {
        allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img']),
      }),
    })),
  });
};
