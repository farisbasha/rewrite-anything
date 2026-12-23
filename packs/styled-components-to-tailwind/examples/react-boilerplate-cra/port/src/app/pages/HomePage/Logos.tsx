import * as React from 'react';
import { ReactComponent as CRALogo } from './assets/cra-logo.svg';
import { ReactComponent as RPLogo } from './assets/rp-logo.svg';
import { ReactComponent as PlusSign } from './assets/plus-sign.svg';

// style.05: the original's `.logo` and `.sign` rules go onto the elements it gave those classes
export function Logos() {
  return (
    <div className="flex items-center text-border">
      <CRALogo className="logo w-[4.5rem] h-[4.5rem]" />
      <PlusSign className="sign w-[2rem] h-[2rem] my-0 mx-[2rem]" />
      <RPLogo className="logo w-[4.5rem] h-[4.5rem]" />
    </div>
  );
}
