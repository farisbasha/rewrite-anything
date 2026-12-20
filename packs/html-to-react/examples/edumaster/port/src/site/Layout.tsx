// The header, mobile drawer and footer that every page file carries its own copy of (layout.01), with the per-file differences
// kept as props (pre-port.02): the home page's header has no ARIA roles and an aria-expanded on the hamburger, and the footer
// comes in four texts. navigation.js (navbar over the banner, drawer, active link), theme-toggle.js and the scroll-to-top
// button of main.js live here as state and effects.
import { Fragment, type ReactNode, useEffect, useLayoutEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Icon } from './Icon';
import { NativeForm, VForm, VInput } from './forms';

const NAV: [string, string][] = [
  ['/index.html', 'Home'],
  ['/pages/courses.html', 'Courses'],
  ['/pages/instructors.html', 'Instructors'],
  ['/pages/about.html', 'About'],
  ['/pages/events.html', 'Events'],
  ['/pages/blog.html', 'Blog'],
  ['/pages/contact.html', 'Contact'],
];

/** highlightActiveNavLink of navigation.js: the file name of the address against the file name of each link (route.07). */
export function isActive(pathname: string, href: string) {
  const pageName = pathname.split('/').pop()?.replace('.html', '') || 'index';
  const linkPage = href.replace('.html', '').split('/').pop() ?? '';
  const home = pageName === 'index' && (linkPage === 'index' || linkPage === '');
  const exact = linkPage === pageName || href.includes(`${pageName}.html`);
  const detail =
    (pageName.startsWith('blog-details') && linkPage === 'blog') ||
    (pageName.startsWith('course-details') && linkPage === 'courses') ||
    (pageName.startsWith('event-details') && linkPage === 'events') ||
    (pageName.startsWith('instructor-details') && linkPage === 'instructors');
  return home || exact || detail;
}

const sun = (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="theme-toggle__svg">
    <circle cx="12" cy="12" r="5" />
    <line x1="12" y1="1" x2="12" y2="3" />
    <line x1="12" y1="21" x2="12" y2="23" />
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
    <line x1="1" y1="12" x2="3" y2="12" />
    <line x1="21" y1="12" x2="23" y2="12" />
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
  </svg>
);
const moon = (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="theme-toggle__svg">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

/** theme-toggle.js: localStorage, else the colour scheme the system prefers, else light; written on <html> (state.04). */
export function preferredTheme() {
  const saved = localStorage.getItem('theme');
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme') ?? preferredTheme());
  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem('theme')) setTheme(e.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', next);
    setTheme(next);
  };
  return [theme, toggle] as const;
}

function useScrollY() {
  // a page file starts at the top; read the offset after App's layout effect has scrolled there, not during render (PORT-LOG 11)
  const [y, setY] = useState(0);
  useEffect(() => {
    const on = () => setY(window.scrollY);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return y;
}

function Header({ home, banner }: { home: boolean; banner: boolean }) {
  const { pathname } = useLocation();
  const [theme, toggleTheme] = useTheme();
  const scrollY = useScrollY();
  const [open, setOpen] = useState<boolean | null>(null);
  const isOpen = open === true;
  // the drawer locks the page's scroll; a new page starts with <body> unstyled (state.09)
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen((o) => (o ? false : o));
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  const solid = !banner || scrollY > 80;
  const navClass = (href: string) => (isActive(pathname, href) ? 'nav-link nav-link--active' : 'nav-link');
  const close = () => setOpen((o) => (o ? false : o));
  return (
    <>
      <header className={solid ? 'navbar navbar--solid' : 'navbar navbar--transparent'} role={home ? undefined : 'banner'}>
        <div className="container navbar__inner">
          <Link to="/index.html" className="navbar__logo" aria-label="EduMaster Home">
            <img src="/Images/normal logo.webp" alt="EduMaster Logo" /> <img src="/Images/darklogo.webp" alt="EduMaster Logo" />
          </Link>
          <nav className="navbar__nav" role={home ? undefined : 'navigation'} aria-label="Primary navigation">
            {NAV.map(([href, label], i) => (
              <Fragment key={href}>
                {i > 0 && ' '}
                <Link to={href} className={navClass(href)}>
                  {label}
                </Link>
              </Fragment>
            ))}
          </nav>
          <Link to="/pages/admissions.html" className="btn btn-accent btn-sm navbar__cta">
            Apply Now
          </Link>{' '}
          <button className="theme-toggle" id="theme-toggle" aria-label="Toggle dark/light mode" onClick={toggleTheme}>
            <span className="theme-toggle__icon">{theme === 'dark' ? sun : moon}</span>
          </button>{' '}
          <button
            className={isOpen ? 'hamburger hamburger--active' : 'hamburger'}
            aria-label="Toggle menu"
            aria-expanded={open === null ? (home ? 'false' : undefined) : isOpen ? 'true' : 'false'}
            onClick={() => setOpen(!isOpen)}
          >
            <span className="hamburger-line" />
            {home && ' '}
            <span className="hamburger-line" />
            {home && ' '}
            <span className="hamburger-line" />
          </button>
        </div>
      </header>
      <div className={isOpen ? 'mobile-overlay mobile-overlay--visible' : 'mobile-overlay'} onClick={close} />
      <nav className={isOpen ? 'mobile-menu mobile-menu--open' : 'mobile-menu'} aria-label="Mobile navigation">
        {NAV.map(([href, label]) => (
          <Fragment key={href}>
            <Link to={href} className={navClass(href)} onClick={close}>
              {label}
            </Link>{' '}
          </Fragment>
        ))}
        <Link to="/pages/admissions.html" className="btn btn-accent btn-sm" style={{ marginTop: '16px', display: 'inline-flex' }}>
          Apply Now
        </Link>
      </nav>
    </>
  );
}

export type FooterKind = 'home' | 'about' | 'list' | 'detail';
const ABOUT: Record<FooterKind, string> = {
  home: 'EduMaster is a premier educational institution committed to providing world-class learning experiences that empower students to achieve their full potential.',
  about: 'Premier educational institution committed to world-class learning experiences that empower students globally.',
  list: 'Premier educational institution committed to world-class learning experiences.',
  detail: 'Premier educational institution committed to world-class learning.',
};

function Footer({ kind, validate }: { kind: FooterKind; validate: boolean }) {
  const year = new Date().getFullYear().toString();
  const field = { type: 'email', placeholder: 'Your email', 'aria-label': 'Newsletter email' };
  const button = (
    <button type="submit" className="btn btn-accent btn-sm">
      Subscribe
    </button>
  );
  return (
    <footer className="footer" role={kind === 'home' ? undefined : 'contentinfo'}>
      <div className="container">
        <div className="footer__grid">
          <div className="footer__col">
            <h4>About EduMaster</h4>
            <p>{ABOUT[kind]}</p>
            <div className="footer__socials">
              <a href="#" aria-label="Facebook">
                <Icon name="facebook" />
              </a>{' '}
              <a href="#" aria-label="Twitter">
                <Icon name="twitter" />
              </a>{' '}
              <a href="#" aria-label="LinkedIn">
                <Icon name="linkedin" />
              </a>{' '}
              <a href="#" aria-label="Instagram">
                <Icon name="instagram" />
              </a>
            </div>
          </div>
          <div className="footer__col">
            <h4>Quick Links</h4>
            <div className="footer__links">
              <Link to="/index.html">Home</Link> <Link to="/pages/about.html">About Us</Link> <Link to="/pages/courses.html">Courses</Link>{' '}
              <Link to="/pages/instructors.html">Instructors</Link> <Link to="/pages/events.html">Events</Link>{' '}
              <Link to="/pages/blog.html">Blog</Link> <Link to="/pages/contact.html">Contact</Link>
            </div>
          </div>
          <div className="footer__col">
            <h4>Support</h4>
            <div className="footer__links">
              <Link to="/pages/faq.html">FAQ</Link> <Link to="/pages/pricing.html">Pricing</Link>{' '}
              <Link to="/pages/admissions.html">Admissions</Link> <a href="#">Privacy Policy</a> <a href="#">Terms of Service</a>
            </div>
          </div>
          <div className="footer__col">
            <h4>Newsletter</h4>
            <p>{kind === 'home' ? 'Subscribe for updates on new courses and events.' : 'Subscribe for updates.'}</p>
            {validate ? (
              <VForm className="footer__newsletter-form">
                <VInput rules="required|email" {...field} /> {button}
              </VForm>
            ) : (
              <NativeForm className="footer__newsletter-form" data-validate="">
                <input data-rules="required|email" {...field} /> {button}
              </NativeForm>
            )}
          </div>
        </div>
        <div className="footer__bottom">
          <p>
            © <span data-current-year="">{year}</span> EduMaster. All rights reserved.
          </p>
          {kind === 'home' && (
            <p>
              Designed with{' '}
              <span role="img" aria-label="love">
                ❤️
              </span>{' '}
              for education
            </p>
          )}
          {kind === 'about' && <p>Designed with ❤️ for education</p>}
        </div>
      </div>
    </footer>
  );
}

function ScrollToTop() {
  const y = useScrollY();
  return (
    <button
      className={y > 500 ? 'scroll-to-top scroll-to-top--visible' : 'scroll-to-top'}
      aria-label="Scroll to top"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
    >
      ↑
    </button>
  );
}

export type PageSpec = { title: string; footer: FooterKind; validate: boolean; banner: boolean };

export function Layout({ spec, children }: { spec: PageSpec; children: ReactNode }) {
  return (
    <>
      <title>{spec.title}</title>
      <Header home={spec.footer === 'home'} banner={spec.banner} />
      {children}
      <Footer kind={spec.footer} validate={spec.validate} />
      <ScrollToTop />
    </>
  );
}
