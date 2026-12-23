import { Feed } from 'feed';
import { posts } from './_posts';

// blog.06: the blog feeds Docusaurus 2.0.1 writes with `feedOptions.type: 'all'` (/blog/rss.xml, /blog/atom.xml,
// /blog/feed.json), built with the library and the version it uses (feed 4.2.2) and the same options as
// @docusaurus/plugin-content-blog 2.0.1 lib/feed.js: the site's title and favicon, the newest post's date as `updated`, each post
// with its date-path id, its address, its description (front matter, else the excerpt below) and its rendered HTML.
const SITE = 'https://testing-library.com';

// The excerpt Docusaurus takes when a post has no description: createExcerpt of @docusaurus/utils 2.0.1
// (lib/markdownUtils.js, MIT, Copyright (c) Facebook, Inc. and its affiliates), unchanged.
export function createExcerpt(fileString: string): string | undefined {
  const fileLines = fileString.trimStart().replace(/^[^\n]*\n[=]+/g, '').split('\n');
  let inCode = false;
  let inImport = false;
  let lastCodeFence = '';
  for (const fileLine of fileLines) {
    if (fileLine === '' && inImport) inImport = false;
    if (!fileLine.trim()) continue;
    if ((/^(?:import|export)\s.*/.test(fileLine) || inImport) && !inCode) {
      inImport = true;
      continue;
    }
    if (fileLine.trim().startsWith('```')) {
      const codeFence = fileLine.trim().match(/^`+/)![0];
      if (!inCode) {
        inCode = true;
        lastCodeFence = codeFence;
      } else if (codeFence.length >= lastCodeFence.length) inCode = false;
      continue;
    } else if (inCode) continue;
    const cleanedLine = fileLine
      .replace(/<[^>]*>/g, '')
      .replace(/^#[^#]+#?/gm, '')
      .replace(/^#{1,6}\s*(?<text>[^#]*)\s*#{0,6}/gm, '$1')
      .replace(/(?<opening>[*_]{1,3})(?<text>.*?)\1/g, '$2')
      .replace(/~~(?<text>\S.*\S)~~/g, '$1')
      .replace(/!\[(?<alt>.*?)\][[(].*?[\])]/g, '$1')
      .replace(/\[\^.+?\](?:: .*$)?/g, '')
      .replace(/\[(?<alt>.*?)\][[(].*?[\])]/g, '$1')
      .replace(/`(?<text>.+?)`/g, '$1')
      .replace(/^\s{0,3}>\s?/g, '')
      .replace(/:::.*/, '')
      .replace(/\s?:(?:::|[^:\n])+:/g, '')
      .replace(/\{#*[\w-]+\}/, '')
      .trim();
    if (cleanedLine) return cleanedLine;
  }
  return undefined;
}

export async function blogFeed() {
  const all = await posts();
  const feed = new Feed({
    id: `${SITE}/blog`,
    title: 'Testing Library Blog',
    updated: all[0]?.data.date,
    language: 'en',
    link: `${SITE}/blog`,
    description: 'Testing Library Blog',
    favicon: `${SITE}/img/octopus-32x32.png`,
    copyright: undefined as unknown as string,
  });
  for (const p of all) {
    feed.addItem({
      title: p.data.title,
      id: p.data.url.replace(/^\/blog/, ''),
      link: SITE + p.data.url,
      date: p.data.date,
      description: p.data.description ?? createExcerpt(p.body ?? ''),
      category: [],
      content: p.rendered?.html ?? '',
      ...(p.data.author ? { author: [{ name: p.data.author, link: p.data.authorURL, email: undefined }] } : {}),
    });
  }
  return feed;
}
