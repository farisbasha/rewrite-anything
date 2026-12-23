import * as React from 'react';

// style.03: font-size 32px with the inherited line height, not text-3xl. style.09: Features renders it as h2 with these classes.
export const titleClass = 'text-[32px] font-bold text-text my-4 mx-0';

export function Title(props: React.HTMLAttributes<HTMLHeadingElement>) {
  // eslint-disable-next-line jsx-a11y/heading-has-content
  return <h1 className={titleClass} {...props} />;
}
