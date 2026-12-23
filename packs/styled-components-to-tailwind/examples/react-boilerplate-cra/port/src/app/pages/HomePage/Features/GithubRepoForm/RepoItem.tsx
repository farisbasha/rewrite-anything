import * as React from 'react';
import { ReactComponent as StarIcon } from './assets/star.svg';
import { ReactComponent as NewWindowIcon } from './assets/new-window.svg';
import { A } from 'app/components/A';

interface Props {
  name: string;
  starCount: number;
  url: string;
}

export function RepoItem({ name, starCount, url }: Props) {
  return (
    <div className="flex items-center py-0 px-[1rem] min-h-[2.75rem] font-medium text-text odd:bg-background-variant">
      <div className="flex-1 py-[0.625rem] px-0">{name}</div>
      <div className="flex">
        {/* style.05: the star is an SVG file with class="icon" */}
        <div className="flex items-center min-w-[6rem] [&_.icon]:mr-[0.125rem]">
          <StarIcon />
          {starCount}
        </div>
        <A href={url} target="_blank" rel="noopener noreferrer">
          <NewWindowIcon />
        </A>
      </div>
    </div>
  );
}
