import * as React from 'react';

// style.05: the original's nested `strong` rule; the strong elements come from the caller's children
export function Lead(props: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className="text-[1.5rem] font-light leading-[1.5] text-text-secondary mt-0 mx-0 mb-[1.5rem] [&_strong]:text-text"
      {...props}
    />
  );
}
