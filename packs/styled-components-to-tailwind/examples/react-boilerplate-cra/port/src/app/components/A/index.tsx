import * as React from 'react';

// style.01, style.04: the original's styled.a
export const aClass =
  'text-primary no-underline hover:underline hover:opacity-80 active:opacity-40';

export function A({
  className,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    // eslint-disable-next-line jsx-a11y/anchor-has-content
    <a className={className ? `${aClass} ${className}` : aClass} {...props} />
  );
}
