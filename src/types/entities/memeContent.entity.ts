import { z } from 'astro/zod';
import type { SchemaContext } from 'astro:content';

export const createMemeContentSchema = (image: SchemaContext['image']) =>
  z.object({
    title: z.string().min(1),
    author: z.string().min(1),
    image: image(),
    imageAlt: z.string().min(1),
    createdAt: z.coerce.date().transform((d) => d.getTime()), // Unix millis
    tags: z.array(z.string().min(1)).default([]),
    externalLinks: z
      .object({
        socials: z
          .object({
            x: z.url().optional(),
            linkedin: z.url().optional(),
            reddit: z.url().optional(),
            instagram: z.url().optional(),
            github: z.url().optional(),
            tiktok: z.url().optional(),
            youtube: z.url().optional(),
          })
          .optional(),
        source: z.url().optional(),
        author: z.url().optional(),
      })
      .optional(),
  });

export type MemeContent = z.infer<ReturnType<typeof createMemeContentSchema>>;
