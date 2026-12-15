import type { SearchParams } from './search-params';

export interface SearchIndexPost {
  slug: string;
  title: string;
  summary: string;
  searchableBody: string;
  author: string;
  authorLabel: string | null;
  topicTitle: string;
  tags: string[];
  visibleTags: string[];
  hiddenTags: string[];
  hiddenTagsLabel: string | null;
  publishedAt: number;
  publicationDateIso: string;
  publicationDateLabel: string;
  readTimeLabel: string;
  bannerSrc: string;
  bannerSrcSet: string;
  bannerWidth: number;
  bannerHeight: number;
  bannerAlt: string;
}

export interface SearchIndexMeme {
  slug: string;
  title: string;
  author: string;
  createdAt: number;
  tags: string[];
  searchableBody: string;
  imageSrc: string;
  imageSrcSet: string;
  imageWidth: number;
  imageHeight: number;
  imageAlt: string;
}

export interface SearchIndex {
  posts: SearchIndexPost[];
  memes: SearchIndexMeme[];
}

export interface SearchData {
  posts: SearchIndexPost[];
  memes: SearchIndexMeme[];
  totalPosts: number;
  totalMemes: number;
  page: number;
  pageSize: number;
}

/**
 * Converts cleaned MDX/Markdown body text into compact plain text suitable
 * for client-side full-text matching.
 */
export function stripMarkdownForSearch(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, (block) =>
      block.replace(/^```[^\n]*\n?/, '').replace(/```$/, ''),
    )
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~>#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeQuery(query: string): string[] {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

function matchesAllTokens(
  haystack: string,
  tokens: readonly string[],
): boolean {
  if (tokens.length === 0) return true;
  const lower = haystack.toLowerCase();
  return tokens.every((token) => lower.includes(token));
}

function matchesAnyCaseInsensitive(
  itemValues: readonly string[],
  selectedValues: readonly string[],
): boolean {
  const selectedLower = new Set(selectedValues.map((v) => v.toLowerCase()));
  return itemValues.some((value) => selectedLower.has(value.toLowerCase()));
}

/**
 * Pure in-memory search and pagination over the build-time static search index.
 */
export function executeSearch(
  index: SearchIndex,
  params: SearchParams,
): SearchData {
  const tokens = params.q ? tokenizeQuery(params.q) : [];
  const hasTags = params.tags !== undefined && params.tags.length > 0;
  const hasTopics = params.topics !== undefined && params.topics.length > 0;

  const includesPosts = params.type === 'all' || params.type === 'post';
  // Memes do not belong to topics; when a topic filter is active in "all"
  // mode, omit memes so topic filtering behaves predictably.
  const includesMemes =
    params.type === 'meme' || (params.type === 'all' && !hasTopics);

  const matchedPosts = includesPosts
    ? index.posts.filter((post) => {
        if (
          hasTopics &&
          params.topics &&
          !matchesAnyCaseInsensitive([post.topicTitle], params.topics)
        ) {
          return false;
        }
        if (
          hasTags &&
          params.tags &&
          !matchesAnyCaseInsensitive(post.tags, params.tags)
        ) {
          return false;
        }
        if (tokens.length > 0) {
          const haystack = [
            post.title,
            post.summary,
            post.searchableBody,
            post.topicTitle,
            post.author,
            post.tags.join(' '),
          ].join('\n');
          if (!matchesAllTokens(haystack, tokens)) {
            return false;
          }
        }
        return true;
      })
    : [];

  const matchedMemes = includesMemes
    ? index.memes.filter((meme) => {
        if (
          hasTags &&
          params.tags &&
          !matchesAnyCaseInsensitive(meme.tags, params.tags)
        ) {
          return false;
        }
        if (tokens.length > 0) {
          const haystack = [
            meme.title,
            meme.searchableBody,
            meme.author,
            meme.tags.join(' '),
          ].join('\n');
          if (!matchesAllTokens(haystack, tokens)) {
            return false;
          }
        }
        return true;
      })
    : [];

  const offset = (params.page - 1) * params.pageSize;

  return {
    posts: matchedPosts.slice(offset, offset + params.pageSize),
    memes: matchedMemes.slice(offset, offset + params.pageSize),
    totalPosts: matchedPosts.length,
    totalMemes: matchedMemes.length,
    page: params.page,
    pageSize: params.pageSize,
  };
}
