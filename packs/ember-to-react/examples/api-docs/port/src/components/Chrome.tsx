// The page chrome: EsHeader (ember-styleguide 11.3.1, with its default links), the API search field (components/api-search.gjs
// and search.gjs, without results: they come from Algolia), EsSidebar and EsFooter. Markup and classes as the addons render them
// (addon.01, addon.02); spaces where the templates leave them (tpl.05).
import { Fragment, type ReactNode, useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { projectService } from '../services/services';
import { useStore } from '../services/store';
import { icons } from '../vendor/styleguide-icons';

type NavLink = { name: string; type: 'link' | 'dropdown'; href?: string };
// ember-styleguide addon/constants/links.js: the header renders only names and types until a dropdown opens
const defaultLinks: NavLink[] = [
  { name: 'Docs', type: 'dropdown' },
  { name: 'Releases', type: 'dropdown' },
  { href: 'https://blog.emberjs.com', name: 'Blog', type: 'link' },
  { name: 'Community', type: 'dropdown' },
  { name: 'About', type: 'dropdown' },
];

function NavbarLink({ link }: { link: NavLink }) {
  const isDropdown = link.type === 'dropdown';
  return (
    <li className={`navbar-list-item ${isDropdown ? 'dropdown' : ''}`}>
      {link.type === 'link' && (
        <a className="navbar-list-item-link" href={link.href}>
          {link.name}
        </a>
      )}
      {link.type === 'dropdown' && (
        <button type="button" className="navbar-list-item-dropdown-toggle " aria-expanded="false">
          {link.name}
        </button>
      )}
    </li>
  );
}

export function EsHeader({ children }: { children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <header className="es-header" role="banner">
      <nav className={`es-navbar ${expanded ? 'navbar-expanded' : ''}`} aria-label="Primary site navigation">
        <a className="navbar-brand-wrapper" href="https://www.emberjs.com">
          <img className="navbar-brand" src="/images/ember-logo.svg" alt="home" width="83" height="40" />
        </a>{' '}
        <button className="navbar-toggler" type="button" aria-expanded={expanded ? 'true' : 'false'} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Hide' : 'Show'} Site Navigation
        </button>{' '}
        <ul className="navbar-list">
          {defaultLinks.map((link) => (
            <NavbarLink key={link.name} link={link} />
          ))}
        </ul>{' '}
        <div className="navbar-end">{children}</div>
      </nav>
    </header>
  );
}

export function ApiSearch() {
  const { version } = useStore(projectService);
  return (
    <div className="search-wrapper">
      <form role="search" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="search-input-ember4" className="screen-reader-text">
          {' Search v'}
          {version}
          {' of the API Docs. Results will update as you type. '}
        </label>{' '}
        <input
          className="search-input"
          id="search-input-ember4"
          type="search"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="Search"
          aria-expanded="false"
        />
      </form>
    </div>
  );
}

export function EsSidebar({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const location = useLocation();
  // EsSidebar closes on the router's routeDidChange (addon.04)
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on every location change
  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);
  return (
    <>
      <nav className="es-sidebar" aria-label="Secondary content navigation" aria-expanded={isOpen ? 'true' : 'false'}>
        <button className="es-button-secondary es-sidebar-close" aria-label="Close Sidebar" type="button" onClick={() => setOpen(false)}>
          {' '}
          <svg width="36" height="36" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M12.343 10.929L18 16.585l5.657-5.656a1 1 0 011.414 1.414L19.415 18l5.656 5.657a1 1 0 01-1.414 1.414L18 19.415l-5.657 5.656a1 1 0 01-1.414-1.414L16.585 18l-5.656-5.657a1 1 0 011.414-1.414z"
              fill="#FFF"
              fillRule="evenodd"
            />
          </svg>{' '}
        </button>{' '}
        <div className="es-sidebar-content">{children}</div>
      </nav>{' '}
      <button className="es-button es-sidebar-toggle" aria-label="Toggle Sidebar" type="button" onClick={() => setOpen(!isOpen)}>
        {' '}
        <svg aria-hidden="true" width="36" height="36" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
          <g fill="#FFF" fillRule="evenodd">
            <path d="M28 24.5a1 1 0 010 2H13a1 1 0 010-2h15zm0-7a1 1 0 010 2H13a1 1 0 010-2h15zm0-7a1 1 0 010 2H13a1 1 0 010-2h15zM9 24a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm0-7a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm0-7a1.5 1.5 0 110 3 1.5 1.5 0 010-3z" />
          </g>
        </svg>{' '}
      </button>
    </>
  );
}

// EsIcon: the icon string inserted as markup in place; with @class, `<svg ` becomes `<svg class="..."`. React renders the outer
// <svg> with the string's attributes and the rest as its inner markup, so no wrapper element is added (tpl.08).
function svgProps(html: string) {
  // parsed as HTML, as Glimmer inserts it (`class="..."xmlns` is not well-formed XML)
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const svg = doc.body.querySelector('svg') as SVGSVGElement;
  const props: Record<string, string> = {};
  for (const attr of Array.from(svg.attributes)) {
    const name =
      attr.name === 'class' ? 'className' : attr.name === 'xmlns:xlink' ? 'xmlnsXlink' : attr.name.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    props[name] = attr.value;
  }
  return { props, inner: svg.innerHTML };
}

function EsIcon({ icon, cls }: { icon: string; cls?: string }) {
  const html = cls ? icons[icon].replace('<svg ', `<svg class="${cls}"`) : icons[icon];
  const { props, inner } = svgProps(html);
  // biome-ignore lint/security/noDangerouslySetInnerHtml: constant markup of the styleguide
  return <svg {...props} dangerouslySetInnerHTML={{ __html: inner }} />;
}

const infoLinks = [
  { name: 'Team', href: 'https://emberjs.com/team' },
  { name: 'Sponsors', href: 'https://emberjs.com/sponsors' },
  { name: 'Security', href: 'https://emberjs.com/security' },
  { name: 'Legal', href: 'https://emberjs.com/about/legal' },
  { name: 'Branding', href: 'https://emberjs.com/logos' },
  { name: 'Community Guidelines', href: 'https://emberjs.com/guidelines' },
];
const socialLinks = [
  { title: 'Twitter', href: 'http://twitter.com/emberjs', cls: 'twitter-logo', label: 'Official Ember Twitter Account' },
  { title: 'GitHub', href: 'https://github.com/emberjs/ember.js', cls: 'github-logo', label: 'Ember.js github repository' },
  { title: 'Discord', href: 'https://discordapp.com/invite/zT3asNS', cls: 'discord-logo', label: 'Join the Ember Community Discord' },
  { title: 'Mastodon', href: 'https://hachyderm.io/@emberjs', cls: 'mastodon-logo', label: 'Official Ember Mastodon Account' },
];
const contributorLinks = [
  { title: 'Netlify', href: 'https://www.netlify.com/', cls: 'netlify-logo' },
  { title: 'Heroku', href: 'https://www.heroku.com/', cls: 'heroku-logo' },
  { title: 'Fastly', href: 'https://www.fastly.com', cls: 'fastly-logo' },
  { title: 'Percy', href: 'https://percy.io', cls: 'percy-logo' },
  { title: 'Dnsimple', href: 'https://dnsimple.link/resolving-emberjs', cls: 'dnsimple-logo-dark' },
];

export function EsFooter() {
  return (
    <footer className="es-footer">
      <div className="footer-info container">
        <div className="footer-info-links">
          <img src="/images/ember-logo.svg" height="40px" width="83px" alt="" role="presentation" className="footer-logo" />{' '}
          <div className="spacer" />{' '}
          {infoLinks.map((link) => (
            <Fragment key={link.name}>
              <a href={link.href} className="info-link">
                {link.name}
              </a>{' '}
            </Fragment>
          ))}
        </div>{' '}
        <div className="footer-social hide-on-mobile">
          {' '}
          {socialLinks.map((link) => (
            <Fragment key={link.title}>
              <a href={link.href} title={link.title} aria-label={link.label} rel="me">
                {' '}
                <EsIcon icon={link.cls} /> {link.title}{' '}
              </a>{' '}
            </Fragment>
          ))}
        </div>
      </div>{' '}
      <div className="footer-help">
        <p className="container py-1">
          {'\n\nIf you want help you can contact us by '}
          <a href="mailto:help@emberjs.com?subject=Help">email</a>
          {', \nopen an '}
          <a href="https://github.com/ember-learn/ember-website/issues/new"> issue</a>
          {', \nor  get realtime help by joining the '}
          <a href="https://discord.gg/emberjs">Ember Discord</a>
          {'.\n\n  '}
        </p>
      </div>{' '}
      <div className="footer-statement">
        <p className="footer-copyright container py-1">
          {' © Copyright '}
          {new Date().getUTCFullYear()}
          {' - '}
          <a href="https://www.tilde.io/" className="footer-copyright">
            Tilde Inc.
          </a>
          {' '}
          <br />
          {' '}
          {'Ember.js is free, open source and always will be.'}
          {' '}
        </p>
      </div>{' '}
      <hr className="footer-spacer container py-0 my-3" />{' '}
      <div className="footer-contributions-wrapper container pt-0 pb-3">
        <div className="footer-contributions">
          {' '}
          <span>Ember is generously supported by</span>{' '}
          <div className="sponsor-icons">
            {' '}
            {contributorLinks.map((link) => (
              <Fragment key={link.title}>
                <a href={link.href} title={link.title} aria-label={link.title} className="mr-2">
                  {' '}
                  <EsIcon icon={link.cls} cls="footer-contributor-logo" />{' '}
                </a>{' '}
              </Fragment>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
