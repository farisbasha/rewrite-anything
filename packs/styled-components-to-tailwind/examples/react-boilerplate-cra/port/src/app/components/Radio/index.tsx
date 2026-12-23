import React, { memo } from 'react';

type InputProps = React.DetailedHTMLProps<
  React.InputHTMLAttributes<HTMLInputElement>,
  HTMLInputElement
>;

interface Props extends InputProps {
  id: string;
  label: string;
  className?: string;
  isSelected?: boolean;
}

// The original styled the input and its label through `input[type='radio'] + label` and the label's ::before (the circle) and
// ::after (the dot). style.07: `peer` on the input, `peer-*` and `before:`/`after:` on the label, content-[''] on both
// pseudo-elements. The original's ::after rule sets `display: none` and then `display: inline-block`, so the dot is always drawn
// (in the background colour until checked); the port keeps that.
const label = [
  'm-0 inline-block pl-[1.375rem] pt-[0.0625rem] relative cursor-pointer text-[0.875rem] text-text z-[1]',
  '[&_a]:text-text [&_a]:no-underline',
  "before:content-[''] before:absolute before:top-[0.25rem] before:left-0 before:inline-block before:w-[1rem] before:h-[1rem] before:rounded-[50%] before:bg-background before:border-2 before:border-solid before:border-border before:[transition:all_0.1s]",
  "after:content-[''] after:absolute after:inline-block after:w-[0.375rem] after:h-[0.375rem] after:rounded-[50%] after:top-[0.5625rem] after:left-[0.3125rem] after:bg-background",
  'hover:before:border-primary',
  'peer-disabled:opacity-60 peer-disabled:cursor-auto peer-disabled:hover:before:border-border',
  'peer-focus:before:[box-shadow:0_0_0_3px_var(--primary-ring)]',
  'peer-checked:before:bg-primary peer-checked:before:border-primary peer-checked:after:inline-block',
].join(' ');

export const Radio = memo(
  ({ id, label: text, className, isSelected, ...restOf }: Props) => {
    return (
      <div className={className}>
        <input
          type="radio"
          id={id}
          checked={isSelected}
          className="peer m-0 opacity-0 w-0 h-0 p-0"
          {...restOf}
        />
        <label htmlFor={id} className={label}>
          {text}
        </label>
      </div>
    );
  },
);
