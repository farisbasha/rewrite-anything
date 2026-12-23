import * as React from 'react';
import { Link as RouterLink, LinkProps } from 'react-router-dom';

// style.10: styled(RouterLink) keeps the router's Link, only the classes are new
export const Link = ({ className, ...props }: LinkProps) => (
  <RouterLink
    className={`text-primary no-underline hover:underline hover:opacity-80 active:opacity-40${
      className ? ` ${className}` : ''
    }`}
    {...props}
  />
);
