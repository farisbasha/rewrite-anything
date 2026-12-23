import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import sidebars from './generated/sidebars.json';

type Entry = { type: 'link' | 'group'; isCurrent?: boolean; entries?: Entry[] };
const flat = (e: Entry[]): Entry[] => e.flatMap((x) => (x.type === 'group' ? flat(x.entries ?? []) : [x]));

// sidebar.01: the Starlight sidebar holds both Docusaurus sidebars as top groups; each page shows only the one it is in,
// and a page in neither has no sidebar (Docusaurus draws none). Previous/next stay inside that sidebar.
export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
  const top = route.sidebar as unknown as Entry[];
  // a page that brings its own sidebar (the blog's StarlightPage) keeps it
  const own = new Set((sidebars as { label: string }[]).map((g) => g.label));
  if (!top.some((g) => g.type === 'group' && own.has((g as unknown as { label: string }).label))) return;
  const mine = top.find((g) => g.type === 'group' && flat(g.entries ?? []).some((l) => l.isCurrent));
  if (!mine) {
    route.sidebar = [];
    route.hasSidebar = false;
    return;
  }
  route.sidebar = mine.entries as typeof route.sidebar;
  const links = flat(mine.entries ?? []);
  const i = links.findIndex((l) => l.isCurrent);
  route.pagination = {
    prev: (links[i - 1] as never) ?? undefined,
    next: (links[i + 1] as never) ?? undefined,
  };
});
