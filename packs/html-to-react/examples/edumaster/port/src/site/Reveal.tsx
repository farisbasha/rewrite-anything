// animations.js: an IntersectionObserver (threshold 0.15, rootMargin '0px 0px -40px') adds `<class>--visible` for each of the
// reveal classes an element carries once it enters the viewport, and never removes it (state.05).
import { createElement, type ElementType, type HTMLAttributes, type ReactNode, useEffect, useRef, useState } from 'react';

const REVEAL = ['reveal', 'reveal-left', 'reveal-right', 'reveal-scale'];

export function useSeen<T extends Element>(options: IntersectionObserverInit, once = true) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries)
        if (e.isIntersecting) {
          setSeen(true);
          if (once) observer.unobserve(e.target);
        }
    }, options);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, seen] as const;
}

type Props = { as?: ElementType; className: string; children?: ReactNode } & HTMLAttributes<HTMLElement> & Record<string, unknown>;

export function R({ as = 'div', className, children, ...rest }: Props) {
  const [ref, seen] = useSeen<HTMLElement>({ threshold: 0.15, rootMargin: '0px 0px -40px' });
  const own = className.split(' ');
  const cls = seen ? [...own, ...REVEAL.filter((r) => own.includes(r)).map((r) => `${r}--visible`)].join(' ') : className;
  return createElement(as, { ref, className: cls, ...rest }, children);
}
