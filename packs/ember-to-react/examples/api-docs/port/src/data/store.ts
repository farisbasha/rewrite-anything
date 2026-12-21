// The data layer of the port: what Ember Data did for the original, written out.
// - findRecord(type, id) builds the request address exactly as app/adapters/application.js does (data.01)
// - one cache entry per type and id holds the promise, as the store's identity map does (data.02)
// - normalize() applies app/serializers/application.js: lower-cased ids, lower-cased belongsTo ids, meta into the meta-store
//   service (data.03, data.04), and the JSONAPISerializer's dasherized attribute keys (data.05)
import { getCompactVersion } from '../lib/versions';
import { metaStore, projectService } from '../services/services';

export type ModelName = 'project' | 'project-version' | 'class' | 'namespace' | 'module' | 'missing';

interface JsonApiRef {
  id: string;
  type: string;
}
interface JsonApiDoc {
  data: {
    id: string;
    type: string;
    attributes: Record<string, unknown>;
    relationships?: Record<string, { data: JsonApiRef | JsonApiRef[] | null }>;
  };
  meta?: Record<string, unknown>;
}

export interface Item {
  name: string;
  file?: string;
  line?: number;
  description?: string;
  itemtype?: string;
  access?: string;
  deprecated?: boolean;
  inherited?: boolean;
  inheritedFrom?: string;
  since?: string;
  static?: number;
  class?: string;
  module?: string;
  params?: { name: string; type?: string; description?: string; props?: { name: string; type?: string; description?: string }[] }[];
  return?: { type?: string; description?: string };
}

/** A record of the documentation models (models/class.js, module.js, namespace.js, missing.js). */
export interface DocRecord {
  modelName: 'class' | 'namespace' | 'module' | 'missing';
  id: string;
  name: string;
  methods: Item[] | undefined;
  properties: Item[] | undefined;
  events: Item[] | undefined;
  access?: string;
  description?: string;
  ogDescription?: string;
  extends?: string;
  uses?: string[];
  since?: string;
  file?: string;
  line?: number;
  module?: string;
  // module attributes
  submodules?: Record<string, unknown>;
  publicclasses?: string[];
  privateclasses?: string[];
  namespaces?: Record<string, unknown>;
  parent?: string;
  staticfunctions?: Record<string, Item[]>;
  allstaticfunctions?: Record<string, Item[]>;
  // relationships (ids)
  parentClassId: string | null;
  projectVersionId: string | null;
}

export interface ProjectRecord {
  modelName: 'project';
  id: string;
  name?: string;
  githubUrl?: string;
  projectVersionIds: string[];
}

export interface ProjectVersionRecord {
  modelName: 'project-version';
  id: string;
  version: string;
  projectId: string | null;
  ids: Record<string, string[]>; // hasMany relationship ids as the documents give them (data.06)
}

const ATTRS: Record<string, string[]> = {
  project: ['name', 'githubUrl'],
  'project-version': ['version'],
  class: ['name', 'methods', 'properties', 'access', 'events', 'description', 'ogDescription', 'extends', 'uses', 'since', 'file', 'line', 'module'],
};
ATTRS.namespace = ATTRS.class;
ATTRS.missing = ATTRS.class;
ATTRS.module = [...ATTRS.class, 'submodules', 'publicclasses', 'privateclasses', 'namespaces', 'parent', 'staticfunctions', 'allstaticfunctions'];

const dasherize = (key: string) => key.replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase();
const pluralize = (name: string) => (name === 'class' ? 'classes' : `${name}s`);

// adapters/application.js keeps the project of the last project or project-version lookup
let currentProject = '';

function normalize(modelName: ModelName, id: string, doc: JsonApiDoc) {
  const { data } = doc;
  const attrs: Record<string, unknown> = {};
  for (const key of ATTRS[modelName]) attrs[key] = data.attributes[dasherize(key)];
  const rel = data.relationships ?? {};
  const one = (name: string): string | null => {
    const d = rel[name]?.data as JsonApiRef | null | undefined;
    return d?.id ? d.id.toLowerCase() : null;
  };
  const many = (name: string): string[] => ((rel[name]?.data as JsonApiRef[] | undefined) ?? []).map((r) => r.id);
  if (modelName === 'project') {
    metaStore.availableProjectVersions[id] = (doc.meta?.availableVersions as string[]) ?? [];
    return { modelName, id: data.id.toLowerCase(), ...attrs, projectVersionIds: many('project-versions') } as ProjectRecord;
  }
  if (modelName === 'project-version') {
    metaStore.addToProjectRevMap(id, doc.meta as Record<string, Record<string, string>>);
    const ids: Record<string, string[]> = {};
    for (const k of ['classes', 'modules', 'namespaces', 'public-classes', 'private-classes', 'public-modules', 'private-modules', 'public-namespaces', 'private-namespaces'])
      ids[k] = many(k);
    return { modelName, id: data.id.toLowerCase(), version: attrs.version as string, projectId: one('project'), ids } as ProjectVersionRecord;
  }
  return {
    modelName,
    id: data.id.toLowerCase(),
    ...attrs,
    parentClassId: one('parent-class'),
    projectVersionId: one('project-version'),
  } as DocRecord;
}

function addressFor(modelName: ModelName, id: string): string {
  const projectName = currentProject;
  let url: string;
  if (['namespace', 'class', 'module'].includes(modelName)) {
    const [version = ''] = id.replace(`${projectName}-`, '').match(/^(\d+\.\d+\.\d+(?:-[a-z]+\.\d+)?)/i) || [];
    let revId = metaStore.getRevId(projectName, version, modelName, id);
    let modelNameToUse = modelName;
    // namespaces that are also classes but not defined properly in yuidocs
    if ((revId === undefined || revId === '') && modelNameToUse === 'class') {
      revId = metaStore.getRevId(projectName, version, 'namespace', id);
      modelNameToUse = 'namespace';
    }
    if (typeof revId === 'undefined') throw new Error('Documentation item not found');
    url = `json-docs/${projectName}/${version}/${pluralize(modelNameToUse)}/${encodeURIComponent(revId)}`;
  } else if (modelName === 'missing') {
    const version = projectService.get().version;
    const revId = metaStore.getRevId(projectName, version, modelName, id);
    url = `json-docs/${projectName}/${version}/${pluralize(modelName)}/${revId}`;
  } else if (modelName === 'project' || modelName === 'project-version') {
    if (modelName === 'project') currentProject = id;
    url = `rev-index/${id}`;
  } else {
    throw new Error('Unexpected model lookup');
  }
  return `${window.location.origin}/${url}.json`;
}

const cache = new Map<string, Promise<unknown>>();

export function findRecord(modelName: 'project', id: string): Promise<ProjectRecord>;
export function findRecord(modelName: 'project-version', id: string): Promise<ProjectVersionRecord>;
export function findRecord(modelName: 'class' | 'namespace' | 'module' | 'missing', id: string): Promise<DocRecord>;
export function findRecord(modelName: ModelName, id: string): Promise<unknown> {
  // shouldReloadRecord of the adapter: a lookup of a project, even from the cache, makes it the current project
  if (modelName === 'project') currentProject = id;
  const key = `${modelName}:${id}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const p = (async () => {
    const url = addressFor(modelName, id);
    let json: JsonApiDoc;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Network response was not ok: ${response.status} ${response.statusText}`);
      json = await response.json();
    } catch (error) {
      console.error(`Failed to fetch or parse JSON from ${url}:`, error);
      throw new Error(`Failed to load data for ${url}: ${(error as Error).message}`);
    }
    return normalize(modelName, id, json);
  })();
  cache.set(key, p);
  p.catch(() => cache.delete(key));
  return p;
}

/** A record that is already loaded (store.peekRecord), for relationships the routes loaded before rendering. */
const loaded = new Map<string, unknown>();
export async function load<T>(p: Promise<T>): Promise<T> {
  const r = (await p) as { modelName: string; id: string };
  loaded.set(`${r.modelName}:${r.id}`, r);
  return r as T;
}
export function peek<T>(modelName: ModelName, id: string | null): T | undefined {
  return id === null ? undefined : (loaded.get(`${modelName}:${id}`) as T | undefined);
}

// models/project-version.js: compactVersion
export const compactVersion = (pv: ProjectVersionRecord) => getCompactVersion(pv.version);
