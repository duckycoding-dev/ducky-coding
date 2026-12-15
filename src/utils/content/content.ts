import { type CollectionEntry, getCollection, getEntry } from 'astro:content';

import { estimateReadTime } from '@utils/read-time/read-time';
import { selectRelatedPosts } from './related-posts';

export type PostEntry = CollectionEntry<'posts'>;
export type TopicEntry = CollectionEntry<'topics'>;
export type MemeEntry = CollectionEntry<'memes'>;

export interface EnrichedPost {
  entry: PostEntry;
  slug: string;
  topic: TopicEntry;
  publishedAtMs: number;
  updatedAtMs: number;
  timeToRead: number;
}

export interface EnrichedTopic {
  entry: TopicEntry;
  postCount: number;
  lastPostDate?: number;
}

export function sortTagsCaseInsensitive(tags: readonly string[]): string[] {
  return [...new Set(tags)].sort((a, b) => {
    const lowerA = a.toLowerCase();
    const lowerB = b.toLowerCase();
    if (lowerA < lowerB) return -1;
    if (lowerA > lowerB) return 1;
    if (a < b) return -1;
    if (a > b) return 1;
    return 0;
  });
}

export async function getPublishedPosts(): Promise<EnrichedPost[]> {
  const [posts, topics] = await Promise.all([
    getCollection('posts', ({ data }) => data.status === 'published'),
    getCollection('topics'),
  ]);

  const topicById = new Map<string, TopicEntry>(
    topics.map((topic) => [topic.id, topic]),
  );

  const enriched: EnrichedPost[] = [];
  for (const entry of posts) {
    const topic =
      topicById.get(entry.data.topic.id) ?? (await getEntry(entry.data.topic));
    if (!topic) {
      throw new Error(
        `Post "${entry.id}" references missing topic "${entry.data.topic.id}"`,
      );
    }

    const createdAtMs = entry.data.createdAt.getTime();
    const publishedAtMs = entry.data.publishedAt?.getTime() ?? createdAtMs;
    const updatedAtMs = entry.data.updatedAt?.getTime() ?? publishedAtMs;
    const timeToRead =
      entry.data.timeToRead ?? estimateReadTime(entry.body ?? '');

    enriched.push({
      entry,
      slug: entry.id,
      topic,
      publishedAtMs,
      updatedAtMs,
      timeToRead,
    });
  }

  return enriched.sort((a, b) => {
    if (a.publishedAtMs !== b.publishedAtMs) {
      return b.publishedAtMs - a.publishedAtMs;
    }
    return a.entry.data.title
      .toLowerCase()
      .localeCompare(b.entry.data.title.toLowerCase());
  });
}

export function getRelatedPosts(
  current: EnrichedPost,
  allPosts: readonly EnrichedPost[],
  limit = 2,
): EnrichedPost[] {
  const toCandidate = (post: EnrichedPost) => ({
    post,
    slug: post.slug,
    title: post.entry.data.title,
    topicId: post.topic.id,
    tags: post.entry.data.tags,
    publishedAtMs: post.publishedAtMs,
    manualRelatedSlugs: post.entry.data.relatedPosts?.map((ref) => ref.id),
  });

  return selectRelatedPosts(
    toCandidate(current),
    allPosts.map(toCandidate),
    limit,
  ).map((item) => item.post);
}

export async function getActiveTopics(): Promise<EnrichedTopic[]> {
  const [topics, publishedPosts] = await Promise.all([
    getCollection('topics'),
    getPublishedPosts(),
  ]);

  const statsByTopicId = new Map<
    string,
    { postCount: number; lastPostDate?: number }
  >();

  for (const post of publishedPosts) {
    const topicId = post.topic.id;
    const prev = statsByTopicId.get(topicId);
    const nextDate =
      prev?.lastPostDate !== undefined
        ? Math.max(prev.lastPostDate, post.publishedAtMs)
        : post.publishedAtMs;
    statsByTopicId.set(topicId, {
      postCount: (prev?.postCount ?? 0) + 1,
      lastPostDate: nextDate,
    });
  }

  return topics
    .map((entry) => {
      const stats = statsByTopicId.get(entry.id);
      return {
        entry,
        postCount: stats?.postCount ?? 0,
        lastPostDate: stats?.lastPostDate,
      };
    })
    .filter((topic) => topic.postCount > 0)
    .sort((a, b) => {
      const dateA = a.lastPostDate ?? 0;
      const dateB = b.lastPostDate ?? 0;
      if (dateA !== dateB) return dateB - dateA;
      return a.entry.data.title
        .toLowerCase()
        .localeCompare(b.entry.data.title.toLowerCase());
    });
}

export async function getAllTopics(): Promise<TopicEntry[]> {
  const topics = await getCollection('topics');
  return topics.sort((a, b) =>
    a.data.title.toLowerCase().localeCompare(b.data.title.toLowerCase()),
  );
}

export async function getAllMemes(): Promise<MemeEntry[]> {
  const memes = await getCollection('memes');
  return memes.sort((a, b) => b.data.createdAt - a.data.createdAt);
}

export async function getAllSearchTags(): Promise<string[]> {
  const [posts, memes] = await Promise.all([
    getCollection('posts', ({ data }) => data.status === 'published'),
    getCollection('memes'),
  ]);

  const tags: string[] = [];
  for (const post of posts) {
    tags.push(...post.data.tags);
  }
  for (const meme of memes) {
    tags.push(...meme.data.tags);
  }

  return sortTagsCaseInsensitive(tags);
}
