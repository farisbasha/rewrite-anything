import * as React from 'react';

export function P(props: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className="text-[1rem] leading-[1.5] text-text-secondary mt-[0.625rem] mx-0 mb-[1.5rem]"
      {...props}
    />
  );
}
