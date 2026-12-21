// app/helpers/github-link.js and app/utils/github-map.js
import semverCompare from './semver-compare';

const githubMap: Record<string, string> = { ember: 'emberjs/ember.js', 'ember-data': 'emberjs/data' };

function mainDir(project: string, version: string): string | undefined {
  if (project === 'ember') return '/';
  if (project === 'ember-data') {
    if (semverCompare(version, '3.11') === -1) return '/';
    return '/packages/-ember-data/';
  }
  return undefined;
}

export function githubLink(project: string, version: string, file: string, line: number | string, isEdit = false): string {
  const isEmberProject = project === 'ember';
  const majorVersion = parseInt(version?.split('.')[0].replace('v', ''), 10);
  const adjustedVersion = isEmberProject && majorVersion >= 6 ? `${version}-ember-source` : version;
  if (isEdit) return `https://github.com/${githubMap[project]}/edit/release${mainDir(project, adjustedVersion)}${file}#L${line}`;
  const fixedFile = file?.replace('../packages/', '../');
  return `https://github.com/${githubMap[project]}/tree/v${adjustedVersion}${mainDir(project, adjustedVersion)}${fixedFile}#L${line}`;
}
