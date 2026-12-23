import * as React from 'react';

// The original's styled.input. `outline: none`, the transition and the focus ring are whole declarations: Tailwind's
// outline-none, transition-* and ring-* write other values. Its `width: 100%` is replaced by the width the caller passes: the
// repository form set its own through a component selector (style.06, cascade.03).
export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`border-2 border-solid border-border rounded-[4px] text-text block text-[1rem] font-medium leading-[1.5] bg-background [transition:border-color_0.15s_ease-in-out,box-shadow_0.15s_ease-in-out] [outline:none] h-[2.75rem] py-0 px-[0.75rem] placeholder:font-light placeholder:text-text-secondary focus:border-primary focus:[box-shadow:0_0_0_3px_var(--primary-ring)] ${
        className ?? 'w-full'
      }`}
      {...props}
    />
  );
}
