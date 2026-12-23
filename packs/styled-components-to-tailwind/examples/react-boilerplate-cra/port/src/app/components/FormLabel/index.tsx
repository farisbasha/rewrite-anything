import * as React from 'react';

// The original's styled.label. Its `margin: 0` is replaced by the margin the caller passes: each wrapper of the original set its
// own margin through a component selector (style.06, cascade.03).
export function FormLabel({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    // eslint-disable-next-line jsx-a11y/label-has-associated-control
    <label
      className={`uppercase font-normal p-0 text-text-secondary text-[0.75rem] ${
        className ?? 'm-0'
      }`}
      {...props}
    />
  );
}
