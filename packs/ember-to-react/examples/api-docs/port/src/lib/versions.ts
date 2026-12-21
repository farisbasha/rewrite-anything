// app/utils/get-compact-version.js, get-last-version.js, helpers/version-lt.js, helpers/is-latest.js
import semverCompare from './semver-compare';

export function getCompactVersion(fullVersion: string): string {
  if (fullVersion.includes('-')) return fullVersion;
  return fullVersion.split('.').slice(0, 2).join('.');
}

export function getLastVersion(projectVersions: string[]): string {
  const sorted = projectVersions.map((v) => v.replace(/ember-data-|ember-/g, '')).sort((a, b) => semverCompare(a, b));
  return sorted[sorted.length - 1];
}

export function versionLt(current: string, compareTo: string): boolean {
  const a = current.split('.').map((x) => parseInt(x));
  const b = compareTo.split('.').map((x) => parseInt(x));
  return a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
}

export function isLatest(version: string, allVersions: string[]): boolean {
  return version === getLastVersion(allVersions);
}
