// templates/project-version.hbs (the sidebar part), components/table-of-projects.hbs, components/table-of-contents.hbs and the
// project-version controller's getters (state.03).
import { Fragment } from 'react';
import { useNavigate } from 'react-router';
import type { ProjectVersionRecord } from '../data/store';
import semverCompare from '../lib/semver-compare';
import { getCompactVersion, versionLt } from '../lib/versions';
import { filterData, metaStore, projectService } from '../services/services';
import { useStore } from '../services/store';
import { EmberLink } from './Link';
import { type Option, PowerSelect } from './PowerSelect';

export function TableOfProjects({ activeProject }: { activeProject: string }) {
  return (
    <ul className="table-of-contents">
      <li className="toc-item">
        <EmberLink route="project" models={['ember']}>
          Home
        </EmberLink>
      </li>{' '}
      <li>Projects</li>{' '}
      <ul className="sub-table-of-contents">
        <li className="toc-item">
          <EmberLink route="project" models={['ember']} currentWhen={activeProject === 'ember'} className="spec-ember">
            Ember
          </EmberLink>
        </li>{' '}
        <li className="toc-item">
          <EmberLink route="project" models={['ember-data']} currentWhen={activeProject === 'ember-data'} className="spec-ember-data">
            EmberData
          </EmberLink>
        </li>{' '}
        <li className="toc-item">
          <EmberLink route="project" models={['ember-cli']} currentWhen={activeProject === 'ember-cli'} className="spec-ember">
            Ember CLI
          </EmberLink>
        </li>
      </ul>
    </ul>
  );
}

function TableOfContents({
  version,
  classesIDs,
  moduleIDs,
  namespaceIDs,
  showPrivateClasses,
  togglePrivateClasses,
  isShowingNamespaces,
}: {
  version: string;
  classesIDs: string[];
  moduleIDs: string[];
  namespaceIDs: string[];
  showPrivateClasses: boolean;
  togglePrivateClasses: () => void;
  isShowingNamespaces: boolean;
}) {
  return (
    <>
      <label className="toc-private-toggle">
        {' '}
        <input type="checkbox" checked={showPrivateClasses} onChange={togglePrivateClasses} className="private-deprecated-toggle" />
        {' Show Private / Deprecated packages '}
      </label>{' '}
      <ul className="table-of-contents ">
        {' '}
        <li className="toc-item toc-group">
          {' Packages '}
          <ul className="sub-table-of-contents modules">
            {moduleIDs.map((moduleID) =>
              moduleID !== '@ember/object/computed' ? (
                <Fragment key={moduleID}>
                  {' '}
                  <li className="toc-item toc-link">
                    <EmberLink route="project-version.modules.module" models={[version, moduleID]}>
                      {moduleID}
                    </EmberLink>
                  </li>{' '}
                </Fragment>
              ) : null,
            )}
          </ul>{' '}
        </li>{' '}
        {isShowingNamespaces && (
          <li className="table-of-contents">
            {' Namespaces '}
            <ul className="sub-table-of-contents namespaces">
              {namespaceIDs.map((namespaceID) => (
                <Fragment key={namespaceID}>
                  {' '}
                  <li className="toc-item toc-link">
                    <EmberLink route="project-version.namespaces.namespace" models={[version, namespaceID]}>
                      {namespaceID}
                    </EmberLink>
                  </li>{' '}
                </Fragment>
              ))}
            </ul>{' '}
          </li>
        )}{' '}
        <li className="table-of-contents">
          {' Classes '}
          <ul className="sub-table-of-contents classes">
            {classesIDs.map((classID) => (
              <Fragment key={classID}>
                {' '}
                <li className="toc-item toc-link">
                  <EmberLink route="project-version.classes.class" models={[version, classID]}>
                    {classID}
                  </EmberLink>
                </li>{' '}
              </Fragment>
            ))}
          </ul>{' '}
        </li>{' '}
      </ul>
    </>
  );
}

// controllers/project-version.js
function getRelationshipIDs(pv: ProjectVersionRecord, rel: string): string[] {
  const projectId = pv.projectId as string;
  return [...pv.ids[rel]].sort().map((id) => id.replace(`${projectId}-`, '').replace(/^\d+\.\d+\.\d+(?:-[a-z]+\.\d+)?-/i, ''));
}
function getModuleRelationships(pv: ProjectVersionRecord, rel: string): string[] {
  return [...pv.ids[rel]]
    .sort()
    .map((id) => id.substring(pv.id.length + 1))
    .filter((id) => id !== 'ember-data-overview');
}

export function projectVersions(projectId: string): Option[] {
  const versions = [...metaStore.availableProjectVersions[projectId]].sort((a, b) => semverCompare(b, a));
  const grouped = new Map<string, Option[]>();
  for (const version of versions) {
    const compactVersion = getCompactVersion(version);
    if (!grouped.has(compactVersion)) grouped.set(compactVersion, []);
    grouped.get(compactVersion)?.push({ id: version, compactVersion });
  }
  return [...grouped.values()].map((g) => g[0]);
}

export function findEndingRoute(o: {
  project: string;
  targetVersion: string;
  currentVersion: string;
  currentUrlVersion: string;
  currentURL: string;
  currentAnchor: string;
}): string {
  const projectVersionID = getCompactVersion(o.targetVersion);
  const boundary = o.project === 'ember' ? '2.16' : o.project === 'ember-data' ? '4.0' : undefined;
  const target = getCompactVersion(o.targetVersion);
  const previous = getCompactVersion(o.currentVersion);
  const prevCmp = semverCompare(previous, boundary as string);
  const targetCmp = semverCompare(target, boundary as string);
  const crossing = (prevCmp < 0 && targetCmp >= 0) || (prevCmp >= 0 && targetCmp < 0);
  if (crossing) return `/${o.project}/${projectVersionID}`;
  return `${o.currentURL.replace(o.currentUrlVersion, projectVersionID)}${o.currentAnchor}`;
}

export function VersionSidebar({ model }: { model: ProjectVersionRecord }) {
  const filters = useStore(filterData);
  const { urlVersion, version } = useStore(projectService);
  const navigate = useNavigate();
  const activeProject = model.projectId as string;
  const showPrivateClasses = filters.showPrivateClasses;
  const versions = projectVersions(activeProject);
  const selected = versions.filter((pV) => pV.id === model.version)[0];
  const shownClassesIDs = getRelationshipIDs(model, showPrivateClasses ? 'classes' : 'public-classes');
  const shownModuleIDs = getModuleRelationships(model, showPrivateClasses ? 'modules' : 'public-modules');
  const shownNamespaceIDs = getRelationshipIDs(model, showPrivateClasses ? 'namespaces' : 'public-namespaces');
  const updateProject = (ver: Option) => {
    // router.currentURL: path and query, without the hash
    const currentURL = window.location.pathname + window.location.search;
    navigate(
      findEndingRoute({
        project: activeProject,
        targetVersion: ver.id,
        currentVersion: version,
        currentUrlVersion: urlVersion as string,
        currentURL,
        currentAnchor: window.location.hash,
      }),
    );
  };
  return (
    <>
      <TableOfProjects activeProject={activeProject} />{' '}
      <div className="select-container">
        {' '}
        <PowerSelect options={versions} selected={selected} onChange={updateProject} ariaLabel="Select a version" />{' '}
      </div>{' '}
      <TableOfContents
        version={urlVersion as string}
        classesIDs={shownClassesIDs}
        moduleIDs={shownModuleIDs}
        namespaceIDs={shownNamespaceIDs}
        showPrivateClasses={showPrivateClasses}
        togglePrivateClasses={() => filterData.set({ showPrivateClasses: !filterData.get().showPrivateClasses })}
        isShowingNamespaces={selected ? versionLt(selected.compactVersion, '2.16') : false}
      />
    </>
  );
}
