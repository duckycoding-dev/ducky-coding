import { z } from 'astro/zod';
import type { SchemaContext } from 'astro:content';

import { HEX_COLOR_PATTERN } from '@utils/topic-accent/topic-accent';

export const createTopicContentSchema = (image: SchemaContext['image']) =>
  z.object({
    title: z.string().min(1),
    slug: z.string().min(1),
    image: image().optional(),
    imageAlt: z.string().min(1).optional(),
    description: z.string().min(1),
    /**
     * Six-digit hex taken from the topic's own brand colour. The hero and the
     * topic card derive their surfaces from it via `color-mix()`.
     */
    accentColor: z.string().regex(HEX_COLOR_PATTERN).optional(),
    externalLink: z.url().optional(),
  });

export type TopicContent = z.infer<ReturnType<typeof createTopicContentSchema>>;
