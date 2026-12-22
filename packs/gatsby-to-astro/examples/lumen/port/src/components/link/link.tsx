// gatsby's <Link> as a plain <a> (pack rules pages.03, pages.04): the href with Gatsby 5's trailing slash, and the
// `activeClassName` plus `aria-current="page"` that Gatsby's Link wrote on the link to the current page. Astro has no
// router: the current path comes from `Astro.url.pathname` as a prop.
import cn from "classnames";
import React, { type FC, type ReactNode } from "react";

interface LinkProps {
  to: string;
  className?: string;
  activeClassName?: string;
  currentPath?: string;
  rel?: string;
  children: ReactNode;
}

const withSlash = (to: string) => (to.endsWith("/") ? to : `${to}/`);

const Link: FC<LinkProps> = ({ to, className, activeClassName, currentPath, rel, children }) => {
  const href = withSlash(to);
  const active = Boolean(activeClassName && currentPath && withSlash(currentPath) === href);
  return (
    <a href={href} rel={rel} className={cn(className, active && activeClassName) || undefined} aria-current={active ? "page" : undefined}>
      {children}
    </a>
  );
};

export { Link };
