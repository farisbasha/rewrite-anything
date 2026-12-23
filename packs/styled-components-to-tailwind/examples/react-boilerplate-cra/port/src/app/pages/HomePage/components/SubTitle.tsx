import * as React from 'react';

export function SubTitle(props: React.HTMLAttributes<HTMLHeadingElement>) {
  // eslint-disable-next-line jsx-a11y/heading-has-content
  return <h3 className="text-[1.25rem] m-0 text-text" {...props} />;
}
