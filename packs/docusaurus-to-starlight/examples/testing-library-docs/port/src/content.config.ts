import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

export const collections = {
  docs: defineCollection({
    loader: docsLoader(),
    schema: docsSchema({ extend: z.object({ lastUpdatedAuthor: z.string().optional() }) }),
  }),
  // blog.02: the posts, written by scripts/convert.mjs; pages in src/pages/blog/
  blog: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/blog' }),
    schema: z.object({
      title: z.string(),
      url: z.string(),
      description: z.string().optional(),
      date: z.coerce.date(),
      author: z.string().optional(),
      authorURL: z.string().optional(),
      authorImageURL: z.string().optional(),
      authorTitle: z.string().optional(),
    }),
  }),
};
