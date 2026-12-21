// The other templates: project-version/index (the two landing pages), modules/module, functions/function, ember-cli,
// not-found and error.
import { Fragment } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router';
import { getCompactVersion } from '../lib/versions';
import { filterData } from '../services/services';
import { useStore } from '../services/store';
import { ClassFieldDescription, type DocModel } from './ClassPage';
import { EmberLink } from './Link';
import { MarkdownToHtml } from './Markdown';
import { EsSidebar } from './Chrome';
import { TableOfProjects } from './Sidebar';

export function EmberLandingPage({ version }: { version: string }) {
  // Static text is written as one string per run, as Glimmer makes one text node of it (tpl.05)
  return (
    <article className="chapter">
      {' '}
      <h1>Ember API Documentation</h1>
      {' '}
      <hr />
      {' '}
      <p>
        {
          " To get started, choose a project (Ember or Ember Data) and a version from the dropdown menu. Ember has core methods used in any app, while Ember Data has documentation of the built-in library for making requests to a back end. If you're looking for documentation of the command line tool used to generate files, build your app, and more, visit "
        }
        <a href="https://cli.emberjs.com/">ember-cli</a>
        {'. The latest testing API is available at '}
        <a href="https://github.com/emberjs/ember-test-helpers/blob/master/API.md">ember-test-helpers</a>
        {'. '}
      </p>
      {' '}
      <h2>Commonly searched-for documentation</h2>
      {' '}
      <ul className="spec-method-list">
        {' '}
        <li>
          {'Components - '}
          <EmberLink route="project-version.classes.class" models={['Component']}>
            Classic
          </EmberLink>
          {' or '}
          <EmberLink route="project-version.modules.module" models={['@glimmer/component']}>
            Glimmer
          </EmberLink>
          {'; a view that is completely isolated'}
        </li>
        {' '}
        <li>
          <EmberLink route="project-version.functions.function" models={['@glimmer/tracking', 'tracked']}>
            Tracked
          </EmberLink>
          {' - make your templates responsive to property updates'}
        </li>
        {' '}
        <li>
          <EmberLink route="project-version.classes.class" models={['ComputedProperty']}>
            Computed Properties
          </EmberLink>
          {' - declare functions as properties'}
        </li>
        {' '}
        <li>
          <EmberLink route="project-version.classes.class" models={['@ember/object/computed']}>
            Computed Macros
          </EmberLink>
          {' - shorter ways of expressing certain types of computed properties'}
        </li>
        {' '}
        <li>
          {' '}
          <EmberLink route="project-version.classes.class" models={['EmberArray']}>
            EmberArray
          </EmberLink>
          {' - contains methods like '}
          <a href={`/ember/${version}/classes/EmberArray#forEach`}>forEach</a>
          {' and '}
          <a href={`/ember/${version}/classes/EmberArray#mapBy`}>mapBy</a>
          {' that help you iterate over Ember Objects '}
        </li>
        {' '}
        <li>
          {' '}
          <EmberLink route="project-version.classes.class" models={['EmberObject']}>
            EmberObject
          </EmberLink>
          {' - the main base class for all Ember objects, including the '}
          <a href={`/ember/${version}/classes/EmberObject#get`}>get</a>
          {' and '}
          <a href={`/ember/${version}/classes/EmberObject#set`}>set</a>
          {' methods '}
        </li>
        {' '}
        <li>
          {' '}
          <EmberLink route="project-version.classes.class" models={['Ember.Templates.helpers']}>
            Ember.Templates.helpers
          </EmberLink>
          {' - built-in functions that can be used in templates, such as the '}
          <a href={`/ember/${version}/classes/Ember.Templates.helpers#each`}>each</a>
          {' and '}
          <a href={`/ember/${version}/classes/Ember.Templates.helpers#on`}>on</a>
          {' helpers '}
        </li>
        {' '}
        <li>
          <EmberLink route="project-version.classes.class" models={['Helper']}>
            Helpers
          </EmberLink>
          {' - a way to define custom display functions that are used in templates'}
        </li>
        {' '}
        <li>
          {' '}
          <EmberLink route="project-version.classes.class" models={['Route']}>
            Route
          </EmberLink>
          {' - used to define individual routes, including the '}
          <a href={`/ember/${version}/classes/Route#model`}>model</a>
          {' hook for loading data '}
        </li>
        {' '}
        <li>
          <EmberLink route="project-version.classes.class" models={['Service']}>
            Service
          </EmberLink>
          {
            ' - an Ember object that lives for the duration of the application, and can be made available in different parts of your application'
          }
        </li>
        {' '}
      </ul>
      {' '}
      <h2>Useful links</h2>
      {' '}
      <ul>
        {' '}
        <li>
          {' '}
          <h5>
            {' '}
            <a href="https://github.com/ember-learn/ember-api-docs">API Documentation Github Repository</a>
            {' '}
          </h5>
          {' '}
        </li>
        {' '}
        <li>
          {' '}
          <h5>
            {' '}
            <a href="https://guides.emberjs.com/release/getting-started/core-concepts/">Ember Core Concepts</a>
            {' '}
          </h5>
          {' '}
        </li>
        {' '}
      </ul>
      {' '}
    </article>
  );
}

export function EmberDataLandingPage() {
  const item = (model: string, label: string, text: string) => (
    <li>
      {' '}
      <EmberLink route="project-version.classes.class" models={[model]}>
        {' '}
        {label}{' '}
      </EmberLink>
      {` - ${text} `}
    </li>
  );
  return (
    <article className="chapter">
      {' '}
      <h1> Ember Data API Documentation </h1> <hr />{' '}
      <p> Ember Data is a library for robustly managing data in applications built with Ember.js. </p>{' '}
      <h2> Commonly searched-for documentation </h2>{' '}
      <ul className="spec-method-list">
        {' '}
        {item('Model', 'Model', 'an object that represents the underlying data that your application presents to the user.')}{' '}
        {item('Store', 'Store', 'a service that contains all of the data for records loaded from the server.')}{' '}
        {item('Adapter', 'Adapter', 'determines how data is persisted to a backend data store.')}{' '}
        {item('Serializer', 'Serializer', 'format the data sent to and received from the backend store.')}{' '}
      </ul>{' '}
      <h2> Useful links </h2>{' '}
      <ul>
        {' '}
        <li>
          {' '}
          <h5>
            {' '}
            <a href="https://github.com/ember-learn/ember-api-docs"> API Documentation Github Repository </a>{' '}
          </h5>{' '}
        </li>{' '}
        <li>
          {' '}
          <h5>
            {' '}
            <a href="https://guides.emberjs.com/release/models/"> Introduction to Ember Data </a>{' '}
          </h5>{' '}
        </li>{' '}
      </ul>{' '}
    </article>
  );
}

// controllers/project-version/modules/module.js
function uniqSorted(a: string[]) {
  return a.filter((x, i) => i === 0 || x !== a[i - 1]);
}

export function ModulePage({ model }: { model: DocModel }) {
  const { showPrivateClasses } = useStore(filterData);
  const r = model.record;
  const compact = getCompactVersion(model.projectVersion.version);
  const submodules = Object.keys(r.submodules ?? {});
  const namespaces = Object.keys(r.namespaces ?? {});
  const classes = showPrivateClasses ? (r.publicclasses ?? []).concat(r.privateclasses ?? []) : (r.publicclasses ?? []);
  const union = [...new Set([...namespaces, ...classes])];
  const classesAndNamespaces = uniqSorted(union.sort());
  let functionHeadings: string[] | undefined;
  if (r.allstaticfunctions && showPrivateClasses) functionHeadings = Object.keys(r.allstaticfunctions).sort();
  else if (r.staticfunctions) functionHeadings = Object.keys(r.staticfunctions).sort();
  const functions = showPrivateClasses && r.allstaticfunctions ? r.allstaticfunctions : r.staticfunctions;
  const headingId = (h: string) => `functions-${h.split('/').slice(-1)[0]}`;
  return (
    <article className="chapter">
      {' '}
      <div className="article-title-wrapper">
        {' '}
        {r.name === 'ember-data-overview' ? (
          <h1 className="module-name">EmberData Overview</h1>
        ) : (
          <h1 className="module-name">
            Package {r.name}{' '}
            {r.access && <span className="access">{r.access}</span>}{' '}
          </h1>
        )}{' '}
      </div>{' '}
      <hr />{' '}
      <p className="attributes">
        {' '}
        {r.parent && (
          <div className="attribute">
            {' '}
            <span className="attribute-label">Parent:</span>{' '}
            <span className="attribute-value">
              <EmberLink route="project-version.modules.module" models={[compact, r.parent]}>
                {r.parent}
              </EmberLink>
            </span>{' '}
          </div>
        )}{' '}
      </p>{' '}
      <p className="description">
        <MarkdownToHtml markdown={r.description} />
      </p>{' '}
      {submodules.length > 0 && (
        <>
          <section>
            {' '}
            <h2 id="submodules" className="anchorable-toc">
              {' '}
              <a href="#submodules" className="toc-anchor" /> Submodules{' '}
            </h2>{' '}
            <ul className="spec-method-list">
              {submodules.map((m) => (
                <Fragment key={m}>
                  {' '}
                  <li>
                    {' '}
                    <EmberLink route="project-version.modules.module" models={[m]}>
                      {' '}
                      {m}{' '}
                    </EmberLink>{' '}
                  </li>{' '}
                </Fragment>
              ))}
            </ul>{' '}
          </section>{' '}
        </>
      )}
      {classesAndNamespaces.length > 0 && (
        <>
          <section>
            {' '}
            <h2 id="classes" className="anchorable-toc">
              {' '}
              <a href="#classes" className="toc-anchor" /> Classes{' '}
            </h2>{' '}
            <ul className="spec-property-list">
              {classesAndNamespaces.map((klass) =>
                !(r.name === 'ember-data' && klass === 'Ember') ? (
                  <Fragment key={klass}>
                    {' '}
                    <li>
                      {' '}
                      <EmberLink route="project-version.classes.class" models={[klass]}>
                        {' '}
                        {klass}{' '}
                      </EmberLink>{' '}
                    </li>{' '}
                  </Fragment>
                ) : null,
              )}
            </ul>{' '}
          </section>{' '}
        </>
      )}
      {functionHeadings && functionHeadings.length > 0 && (
        <>
          {' '}
          <h2 id="functions" className="anchorable-toc">
            {' '}
            <a href="#functions" className="toc-anchor" /> Functions{' '}
          </h2>{' '}
          {functionHeadings.map((h) => (
            <Fragment key={h}>
              {' '}
              <h4 id={headingId(h)} className="anchorable-toc">
                {' '}
                <a href={`#${headingId(h)}`} className="toc-anchor" /> {h}{' '}
              </h4>{' '}
              <ul className="spec-method-list">
                {(functions?.[h] ?? []).map((method) => (
                  <Fragment key={method.name}>
                    {' '}
                    <li>
                      {' '}
                      <EmberLink route="project-version.functions.function" models={[model.project.id, compact, h, method.name]}>
                        {' '}
                        {method.name}{' '}
                      </EmberLink>{' '}
                    </li>{' '}
                  </Fragment>
                ))}
              </ul>{' '}
            </Fragment>
          ))}{' '}
        </>
      )}{' '}
    </article>
  );
}

export function FunctionPage({ model, fn }: { model: DocModel; fn: import('../data/store').Item }) {
  return (
    <article className="chapter">
      {' '}
      <h1 className="module-name">Function</h1> <hr /> <ClassFieldDescription type="method" field={fn} model={model} />{' '}
    </article>
  );
}

export function EmberCliPage() {
  return (
    <div className="sidebar-container sidebar-container--full-width">
      {' '}
      <EsSidebar>
        <TableOfProjects activeProject="ember-cli" />
      </EsSidebar>{' '}
      <section className="content">
        {' '}
        <article className="chapter">
          {' '}
          <h1>Ember CLI API Documentation</h1> <hr />{' '}
          <p>
            {'Ember CLI API documentation is available on '}
            <a href="https://ember-cli.com/api">ember-cli.com/api</a>.
          </p>{' '}
        </article>{' '}
      </section>{' '}
    </div>
  );
}

export function NotFoundPage() {
  return (
    <article className="whoops">
      {' '}
      <img src="/assets/images/stinky-fish.png" alt="tomster stinky fish" />{' '}
      <div className="whoops__message">
        {' '}
        <h2>Ack! 404 friend, you're in the wrong place</h2>{' '}
        <EmberLink route="index">Click here to go home</EmberLink>{' '}
      </div>{' '}
    </article>
  );
}

/** A hook error as the original throws it: a status, and for a failed version switch the attempted project and version. */
export class RouteError extends Error {
  status = 404;
  attemptedProject?: string;
  attemptedVersion?: string;
}

export function ErrorPage() {
  const error = useRouteError() as RouteError | undefined;
  const status = isRouteErrorResponse(error) ? error.status : error?.status;
  return (
    <article className="whoops">
      {' '}
      {status === 404 ? (
        <>
          <h2 className="whoops__title">Ack! 404 friend, you're in the wrong place</h2>{' '}
          {error?.attemptedVersion ? (
            <>
              <h3> {error.message} </h3>{' '}
              <p>
                {' Modules, classes, and functions sometimes move around or are renamed across versions. Try the '}
                <EmberLink route="project-version" models={[error.attemptedProject as string, error.attemptedVersion]}>
                  v{error.attemptedVersion} API docs index.
                </EmberLink>
                {' '}
              </p>{' '}
            </>
          ) : (
            <>
              <p>
                {" This page wasn't found. Please try the "}
                <EmberLink route="index">API docs page</EmberLink>
                {'. If you expected something else to be here, please file a '}
                <a href="https://github.com/ember-learn/ember-api-docs/issues/new" target="_blank" rel="noopener noreferrer">
                  ticket
                </a>
                {'. '}
              </p>{' '}
            </>
          )}
        </>
      ) : (
        <>
          <h2 className="whoops__title"> Whoops! Something went wrong. </h2>{' '}
        </>
      )}
    </article>
  );
}
