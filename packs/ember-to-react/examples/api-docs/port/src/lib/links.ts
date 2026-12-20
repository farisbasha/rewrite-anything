// LinkTo for the port (routing.08, routing.09): Ember fills the dynamic segments a link does not name from the current
// route's params, left to right, and marks the link `active` when it points at the current route with the same params.
// Addresses are written as Ember's router writes them: each segment encoded, `@`, `:` and friends left as they are.
export const encodeSegment = (s: string) =>
  encodeURIComponent(s)
    .replace(/%3A/gi, ':')
    .replace(/%40/gi, '@')
    .replace(/%26/gi, '&')
    .replace(/%3D/gi, '=')
    .replace(/%2B/gi, '+')
    .replace(/%24/gi, '$')
    .replace(/%2C/gi, ',');

export type RouteName =
  | 'index'
  | 'ember-cli'
  | 'project'
  | 'project-version'
  | 'project-version.index'
  | 'project-version.classes.class'
  | 'project-version.functions.function'
  | 'project-version.namespaces.namespace'
  | 'project-version.modules.module'
  | 'not-found';

const SEGMENTS: Record<string, string[]> = {
  index: [],
  'ember-cli': [],
  project: ['project'],
  'project-version': ['project', 'project_version'],
  'project-version.index': ['project', 'project_version'],
  'project-version.classes.class': ['project', 'project_version', 'class'],
  'project-version.functions.function': ['project', 'project_version', 'module', 'fn'],
  'project-version.namespaces.namespace': ['project', 'project_version', 'namespace'],
  'project-version.modules.module': ['project', 'project_version', 'module'],
};

export function urlFor(route: RouteName, models: string[], current: Record<string, string | undefined>): string {
  const names = SEGMENTS[route];
  const missing = names.length - models.length;
  const values: Record<string, string> = {};
  names.forEach((n, i) => {
    values[n] = i < missing ? (current[n] ?? '') : models[i - missing];
  });
  switch (route) {
    case 'index':
      return '/';
    case 'ember-cli':
      return '/ember-cli';
    case 'project':
      return `/${encodeSegment(values.project)}`;
    case 'project-version':
    case 'project-version.index':
      return `/${encodeSegment(values.project)}/${encodeSegment(values.project_version)}`;
    case 'project-version.classes.class':
      return `/${encodeSegment(values.project)}/${encodeSegment(values.project_version)}/classes/${encodeSegment(values.class)}`;
    case 'project-version.functions.function':
      return `/${encodeSegment(values.project)}/${encodeSegment(values.project_version)}/functions/${encodeSegment(values.module)}/${encodeSegment(values.fn)}`;
    case 'project-version.namespaces.namespace':
      return `/${encodeSegment(values.project)}/${encodeSegment(values.project_version)}/namespaces/${encodeSegment(values.namespace)}`;
    case 'project-version.modules.module':
      return `/${encodeSegment(values.project)}/${encodeSegment(values.project_version)}/modules/${encodeSegment(values.module)}`;
    default:
      return '/';
  }
}

/** A link is active when its route is the current route or one of its parents, with the same params. */
export function isActive(route: RouteName, url: string, currentRoute: string, currentPath: string): boolean {
  if (route === 'project-version') return currentRoute.startsWith('project-version') && currentPath.startsWith(url);
  if (route !== currentRoute) return false;
  return decodeURIComponent(url) === decodeURIComponent(currentPath);
}
