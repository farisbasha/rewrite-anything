import { getCollection } from 'astro:content';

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
