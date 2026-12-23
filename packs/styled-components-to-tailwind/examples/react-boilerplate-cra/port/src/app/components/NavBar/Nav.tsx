import * as React from 'react';
import { ReactComponent as DocumentationIcon } from './assets/documentation-icon.svg';
import { ReactComponent as GithubIcon } from './assets/github-icon.svg';

// style.05: the icons are SVG files with class="icon"; the original's nested `.icon` rule stays a variant on the link
const item =
  'text-primary cursor-pointer no-underline flex py-[0.25rem] px-4 text-[0.875rem] font-medium items-center hover:opacity-80 active:opacity-40 [&_.icon]:mr-[0.25rem]';

export function Nav() {
  return (
    <nav className="flex mr-[-1rem]">
      <a
        className={item}
        href="https://cansahin.gitbook.io/react-boilerplate-cra-template/"
        target="_blank"
        title="Documentation Page"
        rel="noopener noreferrer"
      >
        <DocumentationIcon />
        Documentation
      </a>
      <a
        className={item}
        href="https://github.com/react-boilerplate/react-boilerplate-cra-template"
        target="_blank"
        title="Github Page"
        rel="noopener noreferrer"
      >
        <GithubIcon />
        Github
      </a>
    </nav>
  );
}
