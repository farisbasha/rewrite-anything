import type { MouseEvent, ReactNode } from 'react';
import { useLocation, useMatches, useNavigate, useParams } from 'react-router';
import { isActive, type RouteName, urlFor } from '../lib/links';

/** The Ember route name of the deepest match (route objects carry it as their `id`). */
export function useCurrentRoute(): string {
  const matches = useMatches();
  return matches[matches.length - 1]?.id ?? '';
}

/** `<LinkTo>`: `<a class="ember-view [active] ...">`, a client-side transition on a plain left click. */
export function EmberLink({
  route,
  models = [],
  className,
  currentWhen,
  children,
}: {
  route: RouteName;
  models?: string[];
  className?: string;
  currentWhen?: boolean;
  children: ReactNode;
}) {
  const params = useParams();
  const location = useLocation();
  const currentRoute = useCurrentRoute();
  const navigate = useNavigate();
  const href = urlFor(route, models, params);
  const active = currentWhen !== undefined ? currentWhen : isActive(route, href, currentRoute, location.pathname);
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(href);
  };
  return (
    <a className={['ember-view', active ? 'active' : '', className ?? ''].filter(Boolean).join(' ')} href={href} onClick={onClick}>
      {children}
    </a>
  );
}
