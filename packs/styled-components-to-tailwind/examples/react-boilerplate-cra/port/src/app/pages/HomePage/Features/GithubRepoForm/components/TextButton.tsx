import * as React from 'react';

// The original's styled.button (no page renders it; the repository form's wrapper had a rule for it)
export function TextButton({
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`[background:none] [outline:none] p-0 border-none text-primary cursor-pointer hover:opacity-80 hover:underline active:opacity-40 ${
        className ?? 'm-0'
      }`}
      {...props}
    />
  );
}
