// filtering.js on the courses page: category buttons fade cards in and out with inline styles and a 400 ms timer (state.06),
// the search box hides cards whose data-search-item does not contain the lower-cased query, and ?search= fills the box on load
// (route.03). Both write the same inline styles of the same cards, as the original's two handlers do.
import { type CSSProperties, createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';

type Item = { category: string; text: string };
type Ctx = {
  active: string;
  filter: (category: string) => void;
  query: string;
  setQuery: (q: string) => void;
  search: () => void;
  styles: Record<number, CSSProperties>;
  register: (index: number, item: Item) => void;
};
const FilterCtx = createContext<Ctx | null>(null);

export function FilterScope({ children }: { children: ReactNode }) {
  const [params] = useSearchParams();
  const initial = params.get('search') ?? '';
  const items = useRef(new Map<number, Item>());
  const timers = useRef(new Map<number, number>());
  const [active, setActive] = useState('all');
  const [query, setQueryState] = useState(initial);
  const queryRef = useRef(initial);
  const [styles, setStyles] = useState<Record<number, CSSProperties>>({});
  const patch = (index: number, s: CSSProperties) => setStyles((all) => ({ ...all, [index]: { ...all[index], ...s } }));
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const search = () => {
    const phrase = queryRef.current.toLowerCase().trim();
    for (const [i, it] of items.current) patch(i, { display: !phrase || it.text.toLowerCase().includes(phrase) ? '' : 'none' });
  };
  // ?search= on load: the box is filled and the search runs once
  useEffect(() => {
    if (initial) search();
  }, []);

  const ctx: Ctx = {
    active,
    query,
    styles,
    register: (index, item) => items.current.set(index, item),
    setQuery: (q) => {
      queryRef.current = q;
      setQueryState(q);
    },
    search,
    filter: (category) => {
      setActive(category);
      for (const [i, it] of items.current) {
        const t = timers.current.get(i);
        if (t !== undefined) {
          window.clearTimeout(t);
          timers.current.delete(i);
        }
        if (category === 'all' || category === it.category) {
          patch(i, { display: '', opacity: '0', transform: 'scale(0.95)' });
          requestAnimationFrame(() =>
            patch(i, { transition: 'opacity 0.4s ease, transform 0.4s ease', opacity: '1', transform: 'scale(1)' }),
          );
        } else {
          patch(i, { opacity: '0', transform: 'scale(0.95)' });
          timers.current.set(
            i,
            window.setTimeout(() => {
              patch(i, { display: 'none' });
              timers.current.delete(i);
            }, 400),
          );
        }
      }
    },
  };
  return <FilterCtx.Provider value={ctx}>{children}</FilterCtx.Provider>;
}

export function FilterButton({ filter, className, children }: { filter: string; className: string; children: ReactNode }) {
  const f = useContext(FilterCtx);
  const base = className.replace(/\s*filter-btn--active/, '');
  return (
    <button className={f?.active === filter ? `${base} filter-btn--active` : base} data-filter={filter} onClick={() => f?.filter(filter)}>
      {children}
    </button>
  );
}

export function FilterItem({
  index,
  category,
  text,
  render,
}: {
  index: number;
  category: string;
  text: string;
  render: (style: CSSProperties | undefined) => ReactNode;
}) {
  const f = useContext(FilterCtx);
  // registered during render so that the ?search= pass on mount sees every card
  f?.register(index, { category, text });
  const s = f?.styles[index];
  return <>{render(s && Object.keys(s).length ? s : undefined)}</>;
}

export function SearchInput(props: { className: string; placeholder: string; 'aria-label': string; style: CSSProperties }) {
  const f = useContext(FilterCtx);
  return (
    <input
      type="text"
      {...props}
      data-search=""
      value={f?.query ?? ''}
      onChange={(e) => {
        f?.setQuery(e.target.value);
        f?.search();
      }}
    />
  );
}

export function SearchButton({ className, style, children }: { className: string; style: CSSProperties; children: ReactNode }) {
  const f = useContext(FilterCtx);
  return (
    <button className={className} id="search-btn" style={style} onClick={() => f?.search()}>
      {children}
    </button>
  );
}
