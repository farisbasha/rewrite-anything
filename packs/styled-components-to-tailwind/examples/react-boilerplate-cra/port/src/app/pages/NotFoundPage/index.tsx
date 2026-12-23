import * as React from 'react';
import { P } from './P';
import { Link } from 'app/components/Link';
import { NavBar } from 'app/components/NavBar';
import { Helmet } from 'react-helmet-async';

export function NotFoundPage() {
  return (
    <>
      <Helmet>
        <title>404 Page Not Found</title>
        <meta name="description" content="Page not found" />
      </Helmet>
      <NavBar />
      <div className="h-[calc(100vh-4rem)] flex items-center justify-center flex-col min-h-[320px]">
        <div className="mt-[-8vh] font-bold text-text text-[3.375rem]">
          4
          <span role="img" aria-label="Crying Face" className="text-[3.125rem]">
            😢
          </span>
          4
        </div>
        <P>Page not found.</P>
        <Link to={process.env.PUBLIC_URL + '/'}>Return to Home Page</Link>
      </div>
    </>
  );
}
