import { glob } from 'astro/loaders';
import { defineCollection } from 'astro:content';

import { createMemeContentSchema } from '@typings/entities/memeContent.entity';
import { createPostContentSchema } from '@typings/entities/postContent.entity';
import { createTopicContentSchema } from '@typings/entities/topicContent.entity';

const topics = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/topics' }),
  schema: ({ image }) => createTopicContentSchema(image),
});

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: ({ image }) => createPostContentSchema(image),
});

const memes = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/memes' }),
  schema: ({ image }) => createMemeContentSchema(image),
});

export const collections = { posts, topics, memes };
