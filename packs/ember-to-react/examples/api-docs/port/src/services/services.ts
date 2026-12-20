// The application's services (app/services): filter-data, project, meta-store and legacy-module-mappings.
import legacyMappingsJson from 'ember-rfc176-data/mappings.json';
import { getCompactVersion, getLastVersion } from '../lib/versions';
import { createStore } from './store';

// services/filter-data.js
export const filterData = createStore({
  showInherited: false,
  showProtected: false,
  showPrivate: false,
  showDeprecated: false,
  showPrivateClasses: false,
});
export type FilterFlag = 'showInherited' | 'showProtected' | 'showPrivate' | 'showDeprecated';

// services/project.js
export const projectService = createStore({ version: '0.0.0', urlVersion: undefined as string | undefined });

// services/meta-store.js (not rendered from, so a plain object)
type RevDoc = Record<string, Record<string, string>>;
export const metaStore = {
  availableProjectVersions: { ember: [] as string[], 'ember-data': [] as string[] } as Record<string, string[]>,
  projectRevMap: {} as Record<string, RevDoc>,
  addToProjectRevMap(key: string, doc: RevDoc) {
    if (!this.projectRevMap[key]) this.projectRevMap[key] = doc;
  },
  getRevId(project: string, version: string, type: string, id: string): string | undefined {
    const revType = this.projectRevMap[`${project}-${version}`][type];
    const matchingKey = Object.keys(revType).find((key) => key.toLowerCase() === id.toLowerCase());
    return matchingKey === undefined ? undefined : revType[matchingKey];
  },
  getEncodedModulesFromProjectRev(id: string): string[] {
    return Object.keys(this.projectRevMap[id].module).sort();
  },
  getFullVersion(projectName: string, compactProjVersion: string): string | undefined {
    const filtered = (this.availableProjectVersions[projectName] ?? []).filter(
      (v) => getCompactVersion(v) === getCompactVersion(compactProjVersion),
    );
    if (filtered.length === 0) return undefined;
    return getLastVersion(filtered);
  },
};

// services/legacy-module-mappings.js
interface Mapping {
  global?: string;
  module: string;
  export?: string;
  localName?: string;
  replacement?: { module: string };
}
const LOCALNAME_CONVERSIONS: Record<string, string> = { Object: 'EmberObject', Array: 'EmberArray', Error: 'EmberError' };
function buildMappings(mappings: Mapping[]): Mapping[] {
  return mappings.map((item) => {
    const newItem = { ...item };
    if (newItem.localName && LOCALNAME_CONVERSIONS[newItem.localName]) newItem.localName = LOCALNAME_CONVERSIONS[newItem.localName];
    return newItem;
  });
}
const mappings = buildMappings(legacyMappingsJson as Mapping[]);

export const legacyModuleMappings = {
  getModule(name: string, documentedModule: string): string {
    const matches = mappings.filter((e) => e.localName === name);
    return matches.length > 0 ? matches[0].module : documentedModule;
  },
  getNewClassFromOld(oldClassName: string) {
    const matches = mappings.filter((e) => e.global === oldClassName);
    if (matches.length > 0) {
      if (matches[0].localName) return { itemType: 'class', newModule: matches[0].module, newName: matches[0].localName };
      return { itemType: 'function', newModule: matches[0].module, newName: matches[0].export as string };
    }
    return { itemType: 'class', newName: oldClassName } as { itemType: string; newModule?: string; newName: string };
  },
  getNewModuleFromOld(oldModuleName: string) {
    const matches = mappings.filter((e) => e.module === oldModuleName);
    if (matches.length > 0) return { module: (matches[0].replacement as { module: string }).module };
    return { module: oldModuleName };
  },
  hasFunctionMapping(name: string, module: string): boolean {
    return mappings.filter((e) => e.export === name && e.module === module).length > 0;
  },
  hasClassMapping(name: string): boolean {
    return mappings.filter((e) => e.localName === name).length > 0;
  },
};
