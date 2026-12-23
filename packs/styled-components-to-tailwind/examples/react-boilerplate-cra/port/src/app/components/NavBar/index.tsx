import * as React from 'react';
import { Logo } from './Logo';
import { Nav } from './Nav';
import { PageWrapper } from '../PageWrapper';

// The header of the original: its shadow and the blurred background are whole declarations ([box-shadow:...],
// [backdrop-filter:...]), the 0.75 background computed per theme (theme.05) as --background-nav.
export function NavBar() {
  return (
    <header className="[box-shadow:0_1px_0_0_var(--border-light)] h-[4rem] flex fixed top-0 w-full bg-background z-[2] supports-[backdrop-filter:blur(10px)]:[backdrop-filter:blur(10px)] supports-[backdrop-filter:blur(10px)]:[background-color:var(--background-nav)]">
      <PageWrapper className="flex items-center justify-between">
        <Logo />
        <Nav />
      </PageWrapper>
    </header>
  );
}
