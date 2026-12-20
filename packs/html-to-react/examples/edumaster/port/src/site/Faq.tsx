// animations.js: a click on .faq-item__question toggles faq-item--open on its item and aria-expanded on the button.
import { createContext, type ReactNode, useContext, useState } from 'react';
import { R } from './Reveal';

const Ctx = createContext<{ open: boolean; toggle: () => void }>({ open: false, toggle: () => {} });

export function FaqItem({ className, children }: { className: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Ctx.Provider value={{ open, toggle: () => setOpen((o) => !o) }}>
      <R className={open ? `${className} faq-item--open` : className}>{children}</R>
    </Ctx.Provider>
  );
}

export function FaqQuestion({ children, ...rest }: { children: ReactNode; 'aria-controls'?: string }) {
  const { open, toggle } = useContext(Ctx);
  return (
    <button className="faq-item__question" aria-expanded={open ? 'true' : 'false'} {...rest} onClick={toggle}>
      {children}
    </button>
  );
}
