// lumen's GraphQL data layer and createPages as plain functions over the content collections (pack rules data.01, data.04,
// data.07, pages.01, pages.02). One module computes the fields of onCreateNode, the queries of the templates and the route table,
// so the routes and the links agree.
import { type CollectionEntry, getCollection } from 'astro:content';
import config from '../../content/config.json';
import { toKebabCase } from '@/utils/to-kebab-case';

export type Entry = CollectionEntry<'posts'> | CollectionEntry<'pages'>;

export interface Node {
  entry: Entry;
  /** createPage path and every link: `frontmatter.slug || fields.slug` */
  path: string;
  categorySlug?: string;
  tagSlugs?: string[];
}

export interface Pagination {
  currentPage: number;
  prevPagePath: string;
  nextPagePath: string;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export type Route =
  | { template: 'index'; path: string; posts: Node[]; pagination: Pagination }
  | { template: 'category' | 'tag'; path: string; group: string; posts: Node[]; pagination: Pagination }
  | { template: 'post' | 'page'; path: string; node: Node }
  | { template: 'tags' | 'categories'; path: string };

export const site = config;

// onCreateNode: a file without `slug` gets createFilePath (`/<folder>/<name>/`); tags and category get kebab-case paths
function toNode(entry: Entry, folder: 'posts' | 'pages'): Node {
  const dir = (entry.filePath ?? '').split('/').slice(-2, -1)[0];
  const { slug, tags, category } = entry.data;
  return {
    entry,
    path: slug || `/${folder}/${dir}/`,
    tagSlugs: tags?.map((tag) => `/tag/${toKebabCase(tag)}/`),
    categorySlug: category ? `/category/${toKebabCase(category)}` : undefined,
  };
}

let cache: Node[] | undefined;

/** Every markdown node in sorted path order: the order gatsby-source-filesystem creates them with one libuv thread (data.04). */
export async function nodes(): Promise<Node[]> {
  if (cache) return cache;
  const posts = (await getCollection('posts')).map((e) => toNode(e, 'posts'));
  const pages = (await getCollection('pages')).map((e) => toNode(e, 'pages'));
  const all = [...pages, ...posts];
  all.sort((a, b) => ((a.entry.filePath ?? '') < (b.entry.filePath ?? '') ? -1 : 1));
  cache = all;
  return all;
}

/** `filter: { template: { eq: "post" }, draft: { ne: true } }, sort: { frontmatter: { date: DESC } }` (stable sort). */
export async function posts(): Promise<Node[]> {
  const list = (await nodes()).filter((n) => n.entry.data.template === 'post' && n.entry.data.draft !== true);
  return [...list].sort((a, b) => Date.parse(b.entry.data.date ?? '') - Date.parse(a.entry.data.date ?? ''));
}

/** `group(field: frontmatter___tags)`: groups sorted by value. */
export async function groups(field: 'tags' | 'category'): Promise<Array<{ fieldValue: string; totalCount: number }>> {
  const counts = new Map<string, number>();
  for (const n of await posts()) {
    const values = field === 'tags' ? (n.entry.data.tags ?? []) : n.entry.data.category ? [n.entry.data.category] : [];
    for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([fieldValue, totalCount]) => ({ fieldValue, totalCount }));
}

const paginationPath = (base: string, page: number) => [base === '/' ? '' : base, 'page', page].join('/');

function paginate(base: string, list: Node[], limit: number) {
  const total = Math.ceil(list.length / limit);
  return Array.from({ length: total }, (_, page) => ({
    path: page === 0 ? base : paginationPath(base, page),
    posts: list.slice(page * limit, page * limit + limit),
    pagination: {
      currentPage: page,
      prevPagePath: page <= 1 ? base : paginationPath(base, page - 1),
      nextPagePath: paginationPath(base, page + 1),
      hasNextPage: page !== total - 1,
      hasPrevPage: page !== 0,
    },
  }));
}

/** createPages of lumen (internal/gatsby/create-pages.ts), the 404 page aside (src/pages/404.astro). */
export async function routes(): Promise<Route[]> {
  const limit = config.feedLimit ?? 1;
  const out: Route[] = [
    { template: 'tags', path: '/tags' },
    { template: 'categories', path: '/categories' },
  ];
  for (const node of await nodes()) {
    const { template } = node.entry.data;
    if (template === 'page' || template === 'post') out.push({ template, path: node.path, node });
  }
  const all = await posts();
  for (const { fieldValue } of await groups('category')) {
    const list = all.filter((n) => n.entry.data.category === fieldValue);
    for (const p of paginate(`/category/${toKebabCase(fieldValue)}`, list, limit))
      out.push({ template: 'category', group: fieldValue, ...p });
  }
  for (const { fieldValue } of await groups('tags')) {
    const list = all.filter((n) => n.entry.data.tags?.includes(fieldValue));
    for (const p of paginate(`/tag/${toKebabCase(fieldValue)}`, list, limit))
      out.push({ template: 'tag', group: fieldValue, ...p });
  }
  for (const p of paginate('/', all, limit)) out.push({ template: 'index', ...p });
  return out;
}

/** The fields the original's components read from a GraphQL edge (`node.fields`, `node.frontmatter`). */
export const toEdge = (n: Node) => ({
  node: {
    fields: { slug: n.path, categorySlug: n.categorySlug ?? '', tagSlugs: n.tagSlugs },
    frontmatter: {
      title: n.entry.data.title,
      date: n.entry.data.date ?? '',
      category: n.entry.data.category ?? '',
      description: n.entry.data.description,
      slug: n.entry.data.slug,
      template: n.entry.data.template,
    },
  },
});
