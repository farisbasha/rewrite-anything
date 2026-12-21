// app/router.js as a React Router data router (routing.01). One route object per Ember route; the route `id` is the Ember route
// name. Model hooks are loaders (routing.02), redirect hooks throw `redirect` (routing.04), hook errors render the application's
// error template inside <main> (routing.06), and `/*` is the not-found route (routing.07).
import { useEffect } from 'react';
import { createBrowserRouter, type LoaderFunctionArgs, Outlet, redirect, useLoaderData, useLocation, useMatches, useRouteLoaderData } from 'react-router';
import { ApiSearch, EsFooter, EsHeader, EsSidebar } from './components/Chrome';
import { applyVisibilityFilter, ClassPage, type DocModel } from './components/ClassPage';
import { EmberCliPage, EmberDataLandingPage, EmberLandingPage, ErrorPage, FunctionPage, ModulePage, NotFoundPage, RouteError } from './components/Pages';
import { VersionSidebar } from './components/Sidebar';
import { type DocRecord, findRecord, type Item, type ProjectRecord, type ProjectVersionRecord } from './data/store';
import { encodeSegment, urlFor } from './lib/links';
import semverCompare from './lib/semver-compare';
import { getCompactVersion, getLastVersion } from './lib/versions';
import { legacyModuleMappings, metaStore, projectService } from './services/services';

// The route the application is on before a transition: the class route compares it with the target (transition.from).
let committedRoute = '';

// utils/get-full-version.js
function getFullVersion(urlVersion: string, project: string, projectObj: ProjectRecord): string | undefined {
  if (urlVersion === 'release') return metaStore.getFullVersion(project, getCompactVersion(getLastVersion(projectObj.projectVersionIds)));
  return metaStore.getFullVersion(project, urlVersion);
}

// routes/project-version.js model(): shared by the child loaders, which need its result (routing.03)
async function versionModel(params: Record<string, string | undefined>) {
  const project = params.project as string;
  const projectVersionParam = params.project_version as string;
  const projectObj = await findRecord('project', project);
  const projectVersion = getFullVersion(projectVersionParam, project, projectObj);
  const id = `${project}-${projectVersion}`;
  projectService.set({ urlVersion: projectVersionParam, version: projectVersion as string });
  const pv = await findRecord('project-version', id);
  return { project: projectObj, pv };
}

async function projectVersionLoader({ params, request }: LoaderFunctionArgs) {
  const { project, pv } = await versionModel(params);
  // redirect(): only when no class, module, namespace or function is in the address
  const rest = new URL(request.url).pathname.split('/').filter(Boolean).slice(2);
  const transitionVersion = params.project_version as string;
  if (rest[0] === 'modules' && decodeURIComponent(rest[1] ?? '') === 'ember-data-overview' && semverCompare(transitionVersion, '4.7') < 0 && transitionVersion !== 'release')
    throw redirect(`/${params.project}/${transitionVersion}`);
  if (rest.length === 0) {
    const latestVersion = getLastVersion(project.projectVersionIds);
    const isLatestVersion = transitionVersion === latestVersion || transitionVersion === 'release';
    const shouldConvertPackages = semverCompare(pv.version, '2.16') < 0;
    if (!shouldConvertPackages || isLatestVersion) {
      const modules = pv.ids.modules.map((id) => id.substring(pv.id.length + 1));
      if (pv.projectId === 'ember-data' && modules.indexOf('ember-data-overview') !== -1)
        throw redirect(`/${pv.projectId}/${transitionVersion}/modules/ember-data-overview`);
    } else {
      const moduleRevs = metaStore.getEncodedModulesFromProjectRev(pv.id);
      const version = projectService.get().version;
      const parts = moduleRevs[0].split('-');
      let encoded = '';
      parts.forEach((val, index, arr) => {
        if (val === version && !encoded) encoded = arr.slice(index + 1).join('-');
      });
      throw redirect(urlFor('project-version.modules.module', [pv.projectId as string, transitionVersion, decodeURIComponent(encoded)], {}));
    }
  }
  return { project, pv };
}

// routes/project-version/classes/class.js find(): class (or module), then namespace; a failure is a model with isError
async function find(typeName: 'class' | 'module' | 'namespace', id: string): Promise<DocRecord | { isError: true }> {
  try {
    return await findRecord(typeName, id);
  } catch (e1) {
    if (typeName !== 'namespace') {
      console.warn(e1, 'fetching by class or module failed, retrying as namespace');
      try {
        return await findRecord('namespace', id);
      } catch (e2) {
        console.error(e2);
        return { isError: true };
      }
    }
    console.error(e1);
    return { isError: true };
  }
}

async function docLoader(routeName: string, localName: string, typeName: 'class' | 'module' | 'namespace', key: string, args: LoaderFunctionArgs) {
  const { params, request } = args;
  const { project, pv } = await versionModel(params);
  const projectName = params.project as string;
  const projectVersion = getFullVersion(params.project_version as string, projectName, project);
  let klass = params[key] as string;
  if (typeName === 'module') {
    const isNotEmber = klass.match(/@warp-drive|@glimmer|rsvp|jquery/);
    if (!~klass.indexOf(projectName) && !isNotEmber) klass = `${projectName}-${klass}`;
  }
  const model = await find(typeName, `${projectName}-${projectVersion}-${klass}`.toLowerCase());
  if ('isError' in model) {
    if (committedRoute === routeName) {
      const error = new RouteError(
        `We could not find ${localName} ${params[key]} in v${params.project_version} of ${params.project}.`,
      );
      error.attemptedProject = params.project;
      error.attemptedVersion = params.project_version;
      throw error;
    }
    throw new RouteError(`Error retrieving model in routes/project-version/classes/class`);
  }
  // afterModel: wait for the record's relationships (data.07)
  const parentClass = model.parentClassId ? await findRecord('class', model.parentClassId) : undefined;
  // the `show` query parameter, or its default, written into the filter-data service before the page renders (routing.10)
  applyVisibilityFilter(new URL(request.url).searchParams.get('show') ?? 'inherited');
  return { record: model, projectVersion: pv, project, parentClass } satisfies DocModel;
}

async function functionLoader({ params }: LoaderFunctionArgs) {
  const { project, pv } = await versionModel(params);
  const projectName = params.project as string;
  const projectVersion = getFullVersion(params.project_version as string, projectName, project);
  const className = params.module as string;
  const functionName = params.fn as string;
  let fnModule: DocRecord;
  try {
    fnModule = await findRecord('class', `${projectName}-${projectVersion}-${className}`.toLowerCase());
  } catch {
    try {
      fnModule = await findRecord('namespace', `${projectName}-${projectVersion}-${className}`.toLowerCase());
    } catch (e2) {
      if (committedRoute === 'project-version.functions.function') {
        const error = new RouteError(`We could not find function ${className}/${functionName} in v${params.project_version} of ${projectName}.`);
        error.attemptedProject = projectName;
        error.attemptedVersion = params.project_version;
        throw error;
      }
      throw e2;
    }
  }
  const fn = (fnModule.methods ?? []).find((f) => f.name === functionName) as Item;
  return { model: { record: fnModule, projectVersion: pv, project } satisfies DocModel, fn };
}

// page-title: the tokens of the matched routes, most specific first, joined with " | "
function usePageTitle(token: string | undefined) {
  useEffect(() => {
    if (token) document.title = `${token} | ${document.title}`;
  });
}

function Application() {
  const matches = useMatches();
  const location = useLocation();
  useEffect(() => {
    committedRoute = matches[matches.length - 1]?.id ?? '';
  });
  // ember-router-scroll: a transition to another address starts at the top of the page
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on every new address
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => {
    document.title = 'Ember API Documentation';
  });
  return (
    <>
      <EsHeader>
        <ApiSearch />
      </EsHeader>{' '}
      <main>
        {' '}
        <Outlet />{' '}
      </main>{' '}
      <EsFooter />{' '}
      <div id="ember-basic-dropdown-wormhole" />
    </>
  );
}

function ProjectVersion() {
  const { pv } = useLoaderData() as { pv: ProjectVersionRecord };
  usePageTitle(pv.version);
  return (
    <div className="sidebar-container sidebar-container--full-width">
      {' '}
      <EsSidebar>
        {' '}
        <VersionSidebar model={pv} />{' '}
      </EsSidebar>{' '}
      <section className="content-wrapper">
        {' '}
        <Outlet /> <button type="button" className="scroll-to-top" {...{ alt: 'Scroll to top' }} />{' '}
      </section>{' '}
    </div>
  );
}

function VersionIndex() {
  const { pv } = useRouteLoaderData('project-version') as { pv: ProjectVersionRecord };
  return pv.projectId === 'ember-data' ? <EmberDataLandingPage /> : <EmberLandingPage version={pv.version} />;
}

function ClassRoute() {
  const model = useLoaderData() as DocModel;
  usePageTitle(model.record.name);
  return <ClassPage model={model} />;
}

function ModuleRoute() {
  const model = useLoaderData() as DocModel;
  return <ModulePage model={model} />;
}

function FunctionRoute() {
  const { model, fn } = useLoaderData() as { model: DocModel; fn: Item };
  usePageTitle(fn?.name);
  return <FunctionPage model={model} fn={fn} />;
}

function NotFound() {
  usePageTitle('Page Not Found');
  return <NotFoundPage />;
}

function EmberCli() {
  useEffect(() => {
    document.title = 'Ember CLI - Ember API Documentation | Ember API Documentation';
  });
  return <EmberCliPage />;
}

const releaseUrl = (project: string, route: 'project-version.classes.class' | 'project-version.modules.module' | 'project-version.functions.function', ...models: string[]) =>
  urlFor(route, [project, 'release', ...models], {});

export const router = createBrowserRouter([
  {
    id: 'application',
    path: '/',
    element: <Application />,
    children: [
      {
        id: 'app',
        errorElement: <ErrorPage />,
        children: [
          {
            id: 'index',
            index: true,
            // routes/index.js redirect(): the first project that loads
            loader: async () => {
              try {
                await findRecord('project', 'ember');
                return redirect('/ember/release');
              } catch {
                try {
                  await findRecord('project', 'ember-data');
                  return redirect('/ember-data/release');
                } catch {
                  return redirect('/ember-cli');
                }
              }
            },
          },
          { id: 'ember-cli', path: 'ember-cli', element: <EmberCli /> },
          {
            id: 'class',
            path: 'classes/:class',
            loader: ({ params }) => {
              const className = (params.class as string).substr(0, (params.class as string).lastIndexOf('.'));
              const mapped = legacyModuleMappings.getNewClassFromOld(className);
              if (className !== mapped.newName) {
                if (mapped.itemType === 'class') return redirect(releaseUrl('ember', 'project-version.classes.class', mapped.newName));
                return redirect(releaseUrl('ember', 'project-version.functions.function', mapped.newModule as string, mapped.newName));
              }
              return redirect('/ember/release');
            },
          },
          {
            id: 'module',
            path: 'modules/:module',
            loader: ({ params }) => {
              const moduleName = (params.module as string).substr(0, (params.module as string).lastIndexOf('.'));
              const info = legacyModuleMappings.getNewModuleFromOld(moduleName);
              if (moduleName !== info.module) return redirect(releaseUrl('ember', 'project-version.modules.module', info.module));
              return redirect('/ember/release');
            },
          },
          {
            id: 'data-class',
            path: 'data/classes/:class',
            loader: ({ params }) => {
              const className = (params.class as string).substr(0, (params.class as string).lastIndexOf('.'));
              let { newName } = legacyModuleMappings.getNewClassFromOld(className);
              if (newName.substr(0, 3) === 'DS.') newName = newName.substr(3);
              return redirect(releaseUrl('ember-data', 'project-version.classes.class', newName));
            },
          },
          {
            id: 'data-module',
            path: 'data/modules/:module',
            loader: ({ params }) => {
              let moduleName = (params.module as string).substr(0, (params.module as string).lastIndexOf('.'));
              if (moduleName.indexOf('ember-data') === 0) moduleName = `@${moduleName}`;
              const info = legacyModuleMappings.getNewModuleFromOld(moduleName);
              if (info.module === '@ember-data') return redirect('/ember-data/release');
              return redirect(releaseUrl('ember-data', 'project-version.modules.module', info.module));
            },
          },
          {
            id: 'project',
            path: ':project',
            // routes/project.js: old names of the projects, then the release of the project
            loader: async ({ params }) => {
              const projectName = params.project as string;
              let lookUp = 'ember';
              if (projectName.indexOf('data') !== -1) lookUp = 'ember-data';
              if (projectName.indexOf('cli') !== -1) return redirect('/ember-cli');
              const project = await findRecord('project', lookUp);
              return redirect(`/${encodeSegment(project.id)}/release`);
            },
          },
          {
            id: 'project-version',
            path: ':project/:project_version',
            loader: projectVersionLoader,
            element: <ProjectVersion />,
            children: [
              { id: 'project-version.index', index: true, element: <VersionIndex /> },
              {
                id: 'project-version.classes.class',
                path: 'classes/:class',
                loader: (args) => docLoader('project-version.classes.class', 'class', 'class', 'class', args),
                element: <ClassRoute />,
              },
              {
                id: 'project-version.functions.function',
                path: 'functions/:module/:fn',
                loader: functionLoader,
                element: <FunctionRoute />,
              },
              {
                id: 'project-version.namespaces.namespace',
                path: 'namespaces/:namespace',
                loader: (args) => docLoader('project-version.namespaces.namespace', 'namespace', 'namespace', 'namespace', args),
                element: <ClassRoute />,
              },
              {
                id: 'project-version.modules.module',
                path: 'modules/:module',
                loader: (args) => docLoader('project-version.modules.module', 'module', 'module', 'module', args),
                element: <ModuleRoute />,
              },
            ],
          },
          { id: 'not-found', path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]);
