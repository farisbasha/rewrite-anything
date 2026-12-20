// animations.js: on scroll (one update per animation frame) an element with data-parallax that is in the viewport moves by
// translateY(scrollY * speed). Combined here with the reveal classes the same element carries.
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useSeen } from './Reveal';

export function ParallaxReveal({ className, speed, children }: { className: string; speed: number; children: ReactNode }) {
  const [ref, seen] = useSeen<HTMLDivElement>({ threshold: 0.15, rootMargin: '0px 0px -40px' });
  const [y, setY] = useState<number | null>(null);
  const ticking = useRef(false);
  useEffect(() => {
    const onScroll = () => {
      if (ticking.current) return;
      ticking.current = true;
      requestAnimationFrame(() => {
        const el = ref.current;
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.bottom >= 0 && rect.top <= window.innerHeight) setY(window.scrollY * speed);
        }
        ticking.current = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const own = className.split(' ');
  const cls = seen ? [...own, ...['reveal', 'reveal-left', 'reveal-right', 'reveal-scale'].filter((r) => own.includes(r)).map((r) => `${r}--visible`)].join(' ') : className;
  return (
    <div ref={ref} className={cls} data-parallax={String(speed)} style={y === null ? undefined : { transform: `translateY(${y}px)` }}>
      {children}
    </div>
  );
}
