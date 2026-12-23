// gatsby-source-filesystem + gatsby-transformer-remark: the same markdown folders, read by Astro's glob loader (pack rule data.01).
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// `socialImage` names a file next to the markdown; its address is gatsby-source-filesystem's publicURL (images.12)
const markdown = () =>
  z.object({
    title: z.string(),
    date: z.string().optional(),
    template: z.string(),
    draft: z.boolean().optional(),
    slug: z.string().optional(),
    category: z.string().optional(),
    tags: z.array(z.string()).optional(),
    description: z.string().optional(),
    socialImage: z.string().optional(),
  });

const posts = defineCollection({ loader: glob({ pattern: '*/index.md', base: './content/posts' }), schema: markdown });
const pages = defineCollection({ loader: glob({ pattern: '*/index.md', base: './content/pages' }), schema: markdown });

export const collections = { posts, pages };
