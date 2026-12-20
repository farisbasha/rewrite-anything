// main.js: once half of the element is in view, count from 0 to data-count over 2000 ms with an ease-out cubic on
// requestAnimationFrame, written as toLocaleString() plus data-suffix (state.07).
import { useEffect, useState } from 'react';
import { useSeen } from './Reveal';

export function Counter({ className, count, suffix = '' }: { className: string; count: number; suffix?: string }) {
  const [ref, seen] = useSeen<HTMLDivElement>({ threshold: 0.5 });
  const [text, setText] = useState('0');
  useEffect(() => {
    if (!seen) return;
    const start = performance.now();
    let frame = 0;
    const run = (now: number) => {
      const progress = Math.min((now - start) / 2000, 1);
      const eased = 1 - (1 - progress) ** 3;
      setText(Math.floor(eased * count).toLocaleString() + suffix);
      if (progress < 1) frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [seen]);
  return (
    <div ref={ref} className={className} data-count={String(count)} data-suffix={suffix || undefined}>
      {text}
    </div>
  );
}
