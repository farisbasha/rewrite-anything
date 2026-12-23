import { getCollection } from 'astro:content';
import readingTime from 'reading-time';

// blog.01: newest first, as the Docusaurus blog lists them
export async function posts() {
  return (await getCollection('blog')).sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

// the date as Docusaurus 2 prints it under a post title ("March 17, 2019")
export const longDate = (d: Date) =>
  new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);

// blog.03: the blog sidebar of Docusaurus (blogSidebarCount: 'ALL', titled with the default blogSidebarTitle "Recent posts")
// as a Starlight sidebar
export async function blogSidebar() {
  return [{ label: 'Recent posts', items: (await posts()).map((p) => ({ label: p.data.title, link: p.data.url })) }];
}

// blog.07: "6 min read" under the date: Docusaurus 2.0.1's default readingTime (reading-time 1.5.0 on the post's Markdown, its
// minutes rounded up) and its label 'One min read|{readingTime} min read'
export function readingLabel(body: string | undefined) {
  const n = Math.ceil(readingTime(body ?? '').minutes);
  return n === 1 ? 'One min read' : `${n} min read`;
}
