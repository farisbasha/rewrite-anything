// templates/project-version/classes/class.hbs (also the namespace page, routing.05), components/class-field-description,
// methods, properties, events, api-index-filter and api-index; controllers/project-version/classes/class.js.
import { Fragment } from 'react';
import { useLocation, useNavigate } from 'react-router';
import type { DocRecord, Item, ProjectRecord, ProjectVersionRecord } from '../data/store';
import { githubLink } from '../lib/github';
import { getCompactVersion, isLatest } from '../lib/versions';
import { type FilterFlag, filterData, legacyModuleMappings, metaStore } from '../services/services';
import { useStore } from '../services/store';
import { EmberLink } from './Link';
import { ImportExample, MarkdownToHtml } from './Markdown';

export interface DocModel {
  record: DocRecord;
  projectVersion: ProjectVersionRecord;
  project: ProjectRecord;
  parentClass?: DocRecord;
}

// public/assets/images/pen.svg and link.svg of the original, inlined as {{svg-jar}} does (tpl.08)
const pen =
  'M362.7 19.3L314.3 67.7 444.3 197.7l48.4-48.4c25-25 25-65.5 0-90.5L453.3 19.3c-25-25-65.5-25-90.5 0zm-71 71L58.6 323.5c-10.4 10.4-18 23.3-22.2 37.4L1 481.2C-1.5 489.7 .8 498.8 7 505s15.3 8.5 23.7 6.1l120.3-35.4c14.1-4.2 27-11.8 37.4-22.2L421.7 220.3 291.7 90.3z';
const linkIcon =
  'M326.61 185.4c59.75 59.8 58.93 155.69.36 214.58-.1.12-.24.25-.36.37l-67.2 67.2c-59.27 59.27-155.7 59.26-214.96 0-59.27-59.26-59.27-155.7 0-214.96l37.1-37.1c9.85-9.85 26.8-3.3 27.3 10.6a184.27 184.27 0 0 0 9.7 52.72 16.1 16.1 0 0 1-3.8 16.61l-13.08 13.1c-28.02 28.02-28.9 73.65-1.15 101.95 28.02 28.58 74.08 28.75 102.32.51l67.2-67.19a71.98 71.98 0 0 0-10.34-110.4 16.04 16.04 0 0 1-6.95-12.6 39.83 39.83 0 0 1 11.7-29.81l21.06-21.06a16.06 16.06 0 0 1 20.58-1.73 152.48 152.48 0 0 1 20.52 17.2zM467.55 44.44c-59.26-59.26-155.7-59.27-214.96 0l-67.2 67.2-.36.37c-58.57 58.9-59.39 154.78.36 214.59a152.45 152.45 0 0 0 20.52 17.2 16.07 16.07 0 0 0 20.58-1.74l21.06-21.05a39.83 39.83 0 0 0 11.7-29.8 16.04 16.04 0 0 0-6.95-12.61 71.98 71.98 0 0 1-10.34-110.4l67.2-67.2c28.23-28.23 74.3-28.06 102.32.52 27.75 28.3 26.87 73.93-1.15 101.96l-13.1 13.09a16.1 16.1 0 0 0-3.77 16.6c5.86 17.2 9.04 35 9.69 52.73.5 13.9 17.45 20.44 27.29 10.6l37.1-37.1c59.28-59.26 59.28-155.7 0-214.96z';

// models/class.js getters
const shortName = (n: string) => (n.substr(0, 6) === 'Ember.' ? n.substr(6) : n);
function projectNameFromClassName(val: string | undefined, projectId: string) {
  const value = val ?? '';
  if (value.indexOf('Ember.') > -1) return 'ember';
  if (value.indexOf('DS.') > 1) return 'ember-data';
  return projectId;
}
function usesObjects(uses: string[], projectId: string) {
  return uses.map((className) => ({
    name: className,
    shortName: shortName(className),
    projectId: className.substr(0, 6) === 'Ember.' ? 'ember' : className.substr(0, 3) === 'DS' ? 'ember-data' : projectId,
  }));
}

// components/api-index-filter.js
type Filters = ReturnType<typeof filterData.get>;
function filterItems(model: DocModel, itemType: 'methods' | 'properties' | 'events', f: Filters): Item[] {
  let items: Item[] = model.record[itemType] === undefined ? [] : (model.record[itemType] as Item[]);
  if (!f.showInherited) items = items.filter((i) => i.inherited !== true);
  if (!f.showProtected) items = items.filter((i) => i.access !== 'protected');
  if (!f.showPrivate) items = items.filter((i) => i.access !== 'private');
  if (!f.showDeprecated) items = items.filter((i) => i.deprecated !== true);
  // lodash.sortby: a stable sort by name
  const sorted = items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => (a.item.name < b.item.name ? -1 : a.item.name > b.item.name ? 1 : a.index - b.index))
    .map((x) => x.item);
  const deduped: Item[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    if (i === sorted.length - 1) deduped.push(current);
    else {
      const next = sorted[i + 1];
      if (current.name === next.name) {
        const parentFile = model.parentClass?.file;
        deduped.push(model.record.file === current.file || parentFile === current.file ? current : next);
        i += 1;
      } else deduped.push(current);
    }
  }
  return deduped;
}

export function ClassFieldDescription({ type, field, model }: { type: string; field: Item; model: DocModel }) {
  const projectId = model.project.id;
  const version = model.projectVersion.version;
  const hasImportExample = legacyModuleMappings.hasFunctionMapping(field.name, field.class as string);
  const href = githubLink(projectId, version, field.file as string, field.line as number);
  return (
    <section className={`class-field-description ${type}`}>
      {' '}
      <h3 id={field.name} className="class-field-description--header">
        {' '}
        <span className="signature">
          {' '}
          <span className={`${type}-name`}> {field.name} </span>{' '}
          {field.params && field.params.length > 0 && (
            <>
              (<span className="args">{field.params.map((p) => p.name).join(', ')}</span>)
            </>
          )}{' '}
          {field.return && (
            <>
              {' '}
              : <span className="return-type">{field.return.type}</span>{' '}
            </>
          )}
        </span>{' '}
        {field.access && (
          <>
            <span className="access">{field.access}</span>{' '}
          </>
        )}
        {field.deprecated && (
          <>
            <span className="access">deprecated</span>{' '}
          </>
        )}
        <a className="class-field-description--link" href={`#${field.name}`} aria-label={`Jump to ${field.name}`}>
          {' '}
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="20px" height="20px" aria-hidden="true">
            <path d={linkIcon} />
          </svg>{' '}
        </a>{' '}
      </h3>{' '}
      {model.record.module && (
        <div className="attributes">
          {' '}
          <div className="attribute">
            {' '}
            <span className="attribute-label">Module:</span>{' '}
            <span className="attribute-value">
              <EmberLink route="project-version.modules.module" models={[getCompactVersion(version), model.record.module]}>
                {model.record.module}
              </EmberLink>
            </span>{' '}
          </div>{' '}
        </div>
      )}{' '}
      <p className="github-link">
        {' '}
        {field.inherited ? (
          <>
            {'Inherited from '}
            <a href={href} target="_blank" rel="noopener noreferrer">
              {' '}
              {field.inheritedFrom} {field.file}:{field.line}{' '}
            </a>{' '}
          </>
        ) : (
          <>
            {'Defined in '}
            <a href={href} target="_blank" rel="noopener noreferrer">
              {' '}
              {field.file}:{field.line}{' '}
            </a>{' '}
          </>
        )}
      </p>{' '}
      {field.since && (
        <p className="field-since"> Available since v{field.since} </p>
      )}
      {field.static === 1 && field.itemtype === 'method' && hasImportExample && <ImportExample item={`{ ${field.name} }`} pkg={field.class as string} />}{' '}
      <dl className="parameters">
        {(field.params ?? []).map((param) => (
          <Fragment key={param.name}>
            {' '}
            <div className="parameter">
              {' '}
              <dt>{param.name}</dt>{' '}
              <dd className="parameter-type">{param.type}</dd>{' '}
              <dd>
                <MarkdownToHtml markdown={param.description} />
              </dd>{' '}
              {param.props && param.props.length > 0 && (
                <dl className="parameters">
                  {param.props.map((prop) => (
                    <Fragment key={prop.name}>
                      {' '}
                      <div className="prop">
                        {' '}
                        <dt>{prop.name}</dt>{' '}
                        <dd className="parameter-type">{prop.type}</dd>{' '}
                        <dd>
                          <MarkdownToHtml markdown={prop.description} />
                        </dd>{' '}
                      </div>{' '}
                    </Fragment>
                  ))}
                </dl>
              )}{' '}
            </div>{' '}
          </Fragment>
        ))}{' '}
        {field.return && (
          <div className="return">
            {' '}
            <dt>returns</dt>{' '}
            <dd className="return-type">{field.return.type}</dd>{' '}
            <dd>
              <MarkdownToHtml markdown={field.return.description} />
            </dd>{' '}
          </div>
        )}{' '}
      </dl>{' '}
      <MarkdownToHtml markdown={field.description} />{' '}
    </section>
  );
}

function FieldList({ model, kind, type, f }: { model: DocModel; kind: 'methods' | 'properties' | 'events'; type: string; f: Filters }) {
  return (
    <div className="api-index-filter">
      {' '}
      {filterItems(model, kind, f).map((item) => (
        <Fragment key={item.name}>
          {' '}
          <ClassFieldDescription type={type} field={item} model={model} />{' '}
        </Fragment>
      ))}
    </div>
  );
}

const filterTypes = ['inherited', 'protected', 'private', 'deprecated'];
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** controllers/project-version/classes/class.js `visibilityFilter` getter. */
export function visibilityFilter(f: Filters): string {
  const applied = filterTypes.filter((t) => f[`show${capitalize(t)}` as FilterFlag]);
  return applied.length === 0 ? 'inherited' : applied.join(',');
}
// A change of the query parameter that the controller itself made (a checkbox) is not written back into the service: Ember
// copies the address into the controller only when a route is entered or the address changes from outside.
let fromController = false;

/** The setter: the query parameter written into the filter-data service (routing.10, state.05). */
export function applyVisibilityFilter(value = '') {
  if (fromController) {
    fromController = false;
    return;
  }
  const filters = value.split(',');
  const patch: Partial<Filters> = {};
  for (const t of filterTypes) patch[`show${capitalize(t)}` as FilterFlag] = filters.indexOf(t) > -1;
  filterData.set(patch);
}

export function ClassPage({ model }: { model: DocModel }) {
  const f = useStore(filterData);
  const navigate = useNavigate();
  const location = useLocation();
  const r = model.record;
  const projectId = model.project.id;
  const pvVersion = model.projectVersion.version;
  const compact = getCompactVersion(pvVersion);
  const allVersions = metaStore.availableProjectVersions[projectId];
  const hasImportExample = legacyModuleMappings.hasClassMapping(r.name);
  const pkg = legacyModuleMappings.getModule(r.name, r.module as string);
  const updateFilter = (flag: FilterFlag) => {
    filterData.set({ [flag]: !filterData.get()[flag] });
    const value = visibilityFilter(filterData.get());
    const params = new URLSearchParams(location.search);
    if (value === 'inherited') params.delete('show');
    else params.set('show', value);
    const qs = params.toString();
    fromController = true;
    navigate(`${location.pathname}${qs ? `?${qs}` : ''}`);
  };
  const hasMembers = !!((r.methods && r.methods.length) || (r.properties && r.properties.length) || (r.events && r.events.length));
  const sections = [
    { title: 'Methods', items: filterItems(model, 'methods', f), cls: 'spec-method-list' },
    { title: 'Properties', items: filterItems(model, 'properties', f), cls: 'spec-property-list' },
    { title: 'Events', items: filterItems(model, 'events', f), cls: 'spec-event-list' },
  ];
  const checkbox = (id: string, flag: FilterFlag, label: string) => (
    <label className="access-checkbox">
      {' '}
      <input id={id} type="checkbox" checked={f[flag]} onChange={() => updateFilter(flag)} />
      {` ${label} `}
    </label>
  );
  return (
    <>
      <article className="chapter">
        {' '}
        <div className="article-title-wrapper">
          {' '}
          <h1 className="module-name">
            Class {r.name}{' '}
            {r.access && (
              <>
                <span className="access">{r.access}</span>{' '}
              </>
            )}
          </h1>{' '}
          {projectId && r.file && r.line && isLatest(pvVersion, allVersions) && (
            <>
              <a
                data-tooltip="Edit on Github"
                className="edit-icon"
                href={githubLink(projectId, pvVersion, r.file, r.line, true)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
                  <path fill="#E04E39" d={pen} />
                </svg>
              </a>{' '}
            </>
          )}
        </div>{' '}
        <hr />{' '}
        <div className="attributes">
          {' '}
          {r.extends && (
            <>
              <div className="attribute">
                {' '}
                <span className="attribute-label">Extends:</span>{' '}
                <span className="attribute-value">
                  {' '}
                  <EmberLink route="project-version.classes.class" models={[projectNameFromClassName(r.extends, projectId), compact, shortName(r.extends)]}>
                    {' '}
                    {r.extends}{' '}
                  </EmberLink>{' '}
                </span>{' '}
              </div>{' '}
            </>
          )}
          {r.uses && r.uses.length > 0 && (
            <>
              <div className="attribute">
                {' '}
                <span className="attribute-label">Uses:</span>{' '}
                <span className="attribute-value">
                  {' '}
                  {usesObjects(r.uses, projectId).map((parent, idx) => (
                    <Fragment key={parent.name}>
                      {idx !== 0 && <span className="comma">,</span>}{' '}
                      <EmberLink route="project-version.classes.class" models={[parent.projectId, compact, parent.shortName]}>
                        {parent.name}
                      </EmberLink>{' '}
                    </Fragment>
                  ))}
                </span>{' '}
              </div>{' '}
            </>
          )}
          {r.file && (
            <>
              <div className="attribute">
                {' '}
                <span className="attribute-label">Defined in:</span>{' '}
                <span className="attribute-value">
                  {' '}
                  <a href={githubLink(projectId, pvVersion, r.file, r.line as number)} target="_blank" rel="noopener noreferrer">
                    {r.file}:{r.line}
                  </a>{' '}
                </span>{' '}
              </div>{' '}
            </>
          )}
          {r.module && (
            <>
              <div className="attribute">
                {' '}
                <span className="attribute-label">Module:</span>{' '}
                <span className="attribute-value">
                  {' '}
                  <EmberLink route="project-version.modules.module" models={[compact, r.module]}>
                    {' '}
                    {r.module}{' '}
                  </EmberLink>{' '}
                </span>{' '}
              </div>{' '}
            </>
          )}
          {r.since && (
            <>
              <div className="attribute">
                {' '}
                <span className="attribute-label">Since:</span>{' '}
                <span className="attribute-value">v{r.since}</span>{' '}
              </div>{' '}
            </>
          )}
        </div>{' '}
        {hasImportExample && (
          <>
            <ImportExample item={r.name} pkg={pkg} />{' '}
          </>
        )}
        <p className="description">
          <MarkdownToHtml markdown={r.description} />
        </p>{' '}
        <hr />{' '}
        {r.methods && r.methods.length > 0 && (
          <>
            <h2>Methods</h2> <FieldList model={model} kind="methods" type="method" f={f} />{' '}
          </>
        )}
        {r.properties && r.properties.length > 0 && (
          <>
            <h2>Properties</h2> <FieldList model={model} kind="properties" type="property" f={f} />{' '}
          </>
        )}
        {r.events && r.events.length > 0 && (
          <>
            <h2>Events</h2> <FieldList model={model} kind="events" type="event" f={f} />{' '}
          </>
        )}
      </article>{' '}
      <div className="on-this-page-wrapper">
        {' '}
        <div className="on-this-page-wrapper-header">On this page</div> <hr />{' '}
        {hasMembers && (
          <>
            <div className="tabbed-layout">
              {' '}
              <section className="access-checkbox-list">
                {' '}
                {checkbox('inherited-toggle', 'showInherited', 'Inherited')} {checkbox('protected-toggle', 'showProtected', 'Protected')}{' '}
                {checkbox('private-toggle', 'showPrivate', 'Private')} {checkbox('deprecated-toggle', 'showDeprecated', 'Deprecated')}{' '}
              </section>{' '}
              <hr />{' '}
            </div>{' '}
            <div className="api-index-filter">
              {' '}
              <div>
                {sections.map((section) =>
                  section.items.length > 0 ? (
                    <Fragment key={section.title}>
                      {' '}
                      <h3 className="api-index-section-title">{section.title}</h3>{' '}
                      <ul className={section.cls}>
                        {section.items.map((item) => (
                          <Fragment key={item.name}>
                            {' '}
                            <li>
                              {' '}
                              <a href={`#${item.name}`}> {item.name} </a>{' '}
                            </li>{' '}
                          </Fragment>
                        ))}
                      </ul>{' '}
                    </Fragment>
                  ) : null,
                )}
              </div>{' '}
            </div>{' '}
          </>
        )}
      </div>
    </>
  );
}
