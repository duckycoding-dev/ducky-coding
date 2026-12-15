import type { APIRoute, ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';

import DuckyCodingLogo from '@assets/images/DuckyCoding_logo.png';
import { getPostCardPresentation } from '@components/card/post-card';
import {
  getAllMemes,
  getPublishedPosts,
  sortTagsCaseInsensitive,
} from '@utils/content/content';
import { cleanMdxForRss } from '@utils/rss/clean-mdx-for-rss';
import {
  type SearchIndex,
  type SearchIndexMeme,
  type SearchIndexPost,
  stripMarkdownForSearch,
} from '@utils/search/search-engine';

async function buildResponsiveThumbnail(
  image: ImageMetadata,
  widths: readonly number[],
): Promise<{
  src: string;
  srcSet: string;
  width: number;
  height: number;
}> {
  const targetWidths = [
    ...new Set(widths.map((w) => Math.min(w, image.width))),
  ].sort((a, b) => a - b);

  const derivatives = await Promise.all(
    targetWidths.map((width) =>
      getImage({
        src: image,
        width,
        format: 'avif',
      }),
    ),
  );

  const fallback = derivatives[derivatives.length - 1];
  const srcSet = derivatives
    .map((img, i) => `${img.src} ${targetWidths[i]}w`)
    .join(', ');

  const finalWidth = targetWidths[targetWidths.length - 1] ?? image.width;
  const finalHeight = Math.round((finalWidth * image.height) / image.width);

  return {
    src: fallback?.src ?? '',
    srcSet,
    width: finalWidth,
    height: finalHeight,
  };
}

export const GET: APIRoute = async () => {
  const [publishedPosts, allMemes] = await Promise.all([
    getPublishedPosts(),
    getAllMemes(),
  ]);

  const posts: SearchIndexPost[] = await Promise.all(
    publishedPosts.map(
      async ({ entry, slug, topic, publishedAtMs, timeToRead }) => {
        const sortedTags = sortTagsCaseInsensitive(entry.data.tags);
        const presentation = getPostCardPresentation({
          publishedAt: publishedAtMs,
          createdAt: entry.data.createdAt,
          timeToRead,
          tags: sortedTags,
          author: entry.data.author,
        });

        const thumbSource = entry.data.bannerImage ?? DuckyCodingLogo;
        const thumb = await buildResponsiveThumbnail(thumbSource, [300, 600]);

        return {
          slug,
          title: entry.data.title,
          summary: entry.data.summary,
          searchableBody: stripMarkdownForSearch(
            cleanMdxForRss(entry.body ?? ''),
          ),
          author: entry.data.author,
          authorLabel: presentation.authorLabel,
          topicTitle: topic.data.title,
          tags: sortedTags,
          visibleTags: presentation.visibleTags,
          hiddenTags: presentation.hiddenTags,
          hiddenTagsLabel: presentation.hiddenTagsLabel,
          publishedAt: publishedAtMs,
          publicationDateIso: presentation.publicationDate.toISOString(),
          publicationDateLabel: presentation.publicationDateLabel,
          readTimeLabel: presentation.readTimeLabel,
          bannerSrc: thumb.src,
          bannerSrcSet: thumb.srcSet,
          bannerWidth: thumb.width,
          bannerHeight: thumb.height,
          bannerAlt:
            entry.data.bannerImageAlt ?? `Banner for ${entry.data.title}`,
        };
      },
    ),
  );

  const memes: SearchIndexMeme[] = await Promise.all(
    allMemes.map(async (meme) => {
      const thumb = await buildResponsiveThumbnail(meme.data.image, [300, 600]);

      return {
        slug: meme.id,
        title: meme.data.title,
        author: meme.data.author,
        createdAt: meme.data.createdAt,
        tags: sortTagsCaseInsensitive(meme.data.tags),
        searchableBody: stripMarkdownForSearch(cleanMdxForRss(meme.body ?? '')),
        imageSrc: thumb.src,
        imageSrcSet: thumb.srcSet,
        imageWidth: thumb.width,
        imageHeight: thumb.height,
        imageAlt: meme.data.imageAlt || meme.data.title,
      };
    }),
  );

  const payload: SearchIndex = { posts, memes };

  return new Response(JSON.stringify(payload), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
