import * as React from 'react';

interface Props {
  small?: boolean;
}

// theme.07: the keyframes are `rb-rotate` and `rb-dash` in tailwind.config.js. style.08: the `small` prop picks complete classes.
export const LoadingIndicator = (props: Props) => (
  <svg
    viewBox="-24 -24 48 48"
    className={`animate-rb-rotate origin-center ${
      props.small ? 'h-[1.25rem] w-[1.25rem]' : 'h-[3rem] w-[3rem]'
    }`}
  >
    <circle
      cx="0"
      cy="0"
      r="20"
      fill="none"
      strokeWidth="4"
      className="animate-rb-dash stroke-primary [stroke-linecap:round]"
    ></circle>
  </svg>
);
