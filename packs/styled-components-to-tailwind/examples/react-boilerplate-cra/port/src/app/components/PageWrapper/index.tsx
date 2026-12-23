import * as React from 'react';

// The original's styled.div; the nav bar adds its own layout classes (style.06)
export function PageWrapper({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`w-[960px] mx-auto my-0 px-6 py-0 box-content${
        className ? ` ${className}` : ''
      }`}
      {...props}
    />
  );
}
