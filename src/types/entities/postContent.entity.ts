import { z } from 'astro/zod';
import { reference, type SchemaContext } from 'astro:content';

export const ContentStatusSchema = z
  .enum(['draft', 'published', 'deleted'])
  .default('draft');

export type ContentStatus = z.infer<typeof ContentStatusSchema>;

export const createPostContentSchema = (image: SchemaContext['image']) =>
  z.object({
    title: z.string().min(1),
    bannerImage: image().optional(),
    bannerImageAlt: z.string().min(1).optional(),
    summary: z.string().min(1),
    author: z.string().min(1).default('DuckyCoding'),
    topic: reference('topics'),
    language: z.string().min(1).default('en'),
    timeToRead: z.number().int().min(1).optional(), // minutes; auto-estimated from body when omitted
    status: ContentStatusSchema,
    tags: z.array(z.string().min(1)).min(1),
    relatedPosts: z.array(reference('posts')).optional(),
    isFeatured: z.boolean().default(false),
    createdAt: z.coerce.date(),
    publishedAt: z.coerce.date().optional(),
    updatedAt: z.coerce.date().optional(),
  });

export type PostContent = z.infer<ReturnType<typeof createPostContentSchema>>;
