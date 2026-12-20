// <PowerSelect @searchEnabled @searchField @ariaLabel @required> of ember-power-select 8.12.1 on ember-basic-dropdown 8.11.0,
// as the version select uses it: the trigger, the content rendered into #ember-basic-dropdown-wormhole and positioned from the
// trigger (calculateWormholedPosition: horizontal and vertical `auto`, the trigger's width), the search field focused on open,
// and the keyboard: Enter or Space on the trigger opens, typing filters, the arrows move the highlight, Enter chooses (addon.03).
import { type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface Option {
  id: string;
  compactVersion: string;
}

const strip = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const matches = (value: string, text: string) => strip(value).toUpperCase().indexOf(strip(text).toUpperCase()) >= 0;

type Position = { h: 'left' | 'right'; v: 'below' | 'above'; style: Record<string, string> };

function calculatePosition(trigger: HTMLElement, content: HTMLElement, previous: Position | null): Position {
  const scroll = { left: window.pageXOffset, top: window.pageYOffset };
  const t = trigger.getBoundingClientRect();
  const { height: dropdownHeight } = content.getBoundingClientRect();
  const viewportWidth = document.body.clientWidth || window.innerWidth;
  const style: Record<string, number> = {};
  const dropdownWidth = t.width;
  style.width = dropdownWidth;
  const isBodyRelative = window.getComputedStyle(document.body).getPropertyValue('position') === 'relative';
  const triggerLeftWithScroll = t.left + (isBodyRelative ? 0 : scroll.left);
  let h: 'left' | 'right';
  const leftVisible = Math.min(viewportWidth, t.left + dropdownWidth) - Math.max(0, t.left);
  const rightVisible = Math.min(viewportWidth, t.left + t.width) - Math.max(0, t.left + t.width - dropdownWidth);
  if (dropdownWidth > leftVisible && rightVisible > leftVisible) h = 'right';
  else if (dropdownWidth > rightVisible && leftVisible > rightVisible) h = 'left';
  else h = previous?.h ?? 'left';
  if (h === 'right') style.right = viewportWidth - (triggerLeftWithScroll + t.width);
  else style.left = triggerLeftWithScroll;
  const triggerTopWithScroll = t.top + (isBodyRelative ? 0 : scroll.top);
  const viewportBottom = scroll.top + window.innerHeight;
  const enoughRoomBelow = triggerTopWithScroll + t.height + dropdownHeight < viewportBottom;
  const enoughRoomAbove = t.top > dropdownHeight;
  let v: 'below' | 'above';
  if (!enoughRoomBelow && !enoughRoomAbove) v = 'below';
  else if (previous?.v === 'below' && !enoughRoomBelow && enoughRoomAbove) v = 'above';
  else if (previous?.v === 'above' && !enoughRoomAbove && enoughRoomBelow) v = 'below';
  else if (!previous) v = enoughRoomBelow ? 'below' : 'above';
  else v = previous.v;
  style.top = triggerTopWithScroll + (v === 'below' ? t.height : -dropdownHeight);
  const css: Record<string, string> = {};
  for (const k of ['width', 'left', 'right', 'top']) if (style[k] !== undefined) css[k] = `${style[k]}px`;
  return { h, v, style: css };
}

export function PowerSelect({
  options,
  selected,
  onChange,
  ariaLabel,
}: {
  options: Option[];
  selected: Option | undefined;
  onChange: (o: Option) => void;
  ariaLabel: string;
}) {
  const [isOpen, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [highlighted, setHighlighted] = useState(0);
  const [position, setPosition] = useState<Position | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const results = search ? options.filter((o) => matches(o.compactVersion, search)) : options;

  const open = () => {
    setSearch('');
    setHighlighted(0);
    setPosition(null);
    setOpen(true);
  };
  const close = () => setOpen(false);
  const choose = (o: Option | undefined) => {
    if (!o) return;
    close();
    onChange(o);
  };

  useLayoutEffect(() => {
    if (isOpen && !position && triggerRef.current && contentRef.current)
      setPosition(calculatePosition(triggerRef.current, contentRef.current, null));
  }, [isOpen, position]);
  // the search field takes the focus once the content sits under the trigger (a focus before would scroll to the body's end)
  useEffect(() => {
    if (isOpen && position) inputRef.current?.focus();
  }, [isOpen, position]);
  useEffect(() => {
    if (!isOpen) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!triggerRef.current?.contains(target) && !contentRef.current?.contains(target)) close();
    };
    document.addEventListener('mousedown', onDown, true);
    return () => document.removeEventListener('mousedown', onDown, true);
  }, [isOpen]);

  const onTriggerKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (isOpen) close();
      else open();
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !isOpen) {
      e.preventDefault();
      open();
    } else if (e.key === 'Escape') close();
  };
  const onSearchKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      choose(results[highlighted]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlighted((h) => Math.min(h + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlighted((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Escape' || e.key === 'Tab') close();
  };

  const uid = 'ember11';
  const wormhole = document.getElementById('ember-basic-dropdown-wormhole');
  const triggerClass = [
    'ember-view ember-basic-dropdown-trigger',
    isOpen && position ? `ember-basic-dropdown-trigger--${position.h}` : '',
    isOpen && position ? `ember-basic-dropdown-trigger--${position.v}` : '',
    'ember-power-select-trigger',
  ]
    .filter(Boolean)
    .join(' ');
  const count = results.length;
  return (
    <>
      <div
        ref={triggerRef}
        id="ember10-trigger"
        className={triggerClass}
        tabIndex={0}
        aria-label={ariaLabel}
        {...{ 'aria-required': '' as unknown as boolean }}
        aria-autocomplete="list"
        role="combobox"
        data-ebd-id={`${uid}-trigger`}
        aria-owns={`ember-basic-dropdown-content-${uid}`}
        aria-controls={`ember-basic-dropdown-content-${uid}`}
        aria-expanded={isOpen ? 'true' : 'false'}
        aria-disabled="false"
        onMouseDown={(e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          if (isOpen) close();
          else open();
        }}
        onKeyDown={onTriggerKeyDown}
      >
        <span className="ember-power-select-selected-item"> {selected?.compactVersion} </span>{' '}
        <span className="ember-power-select-status-icon" />{' '}
      </div>{' '}
      {isOpen ? (
        <div className="ember-basic-dropdown-content-wormhole-origin" />
      ) : (
        <div id={`ember-basic-dropdown-content-${uid}`} className="ember-basic-dropdown-content-placeholder" style={{ display: 'none' }} />
      )}
      {isOpen &&
        wormhole &&
        createPortal(
          <div
            ref={contentRef}
            id={`ember-basic-dropdown-content-${uid}`}
            className={[
              'ember-view ember-basic-dropdown-content',
              position ? `ember-basic-dropdown-content--${position.h}` : '',
              position ? `ember-basic-dropdown-content--${position.v}` : '',
              'ember-basic-dropdown--transitioned-in ember-power-select-dropdown',
            ]
              .filter(Boolean)
              .join(' ')}
            style={position?.style}
          >
            <div className="ember-power-select-search">
              <input
                ref={inputRef}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                className="ember-power-select-search-input"
                role="combobox"
                aria-activedescendant={`${uid}-${highlighted}`}
                aria-controls={`ember-power-select-options-${uid}`}
                aria-owns={`ember-power-select-options-${uid}`}
                aria-autocomplete="list"
                aria-haspopup="listbox"
                aria-expanded="true"
                aria-label={ariaLabel}
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setHighlighted(0);
                }}
                onKeyDown={onSearchKeyDown}
              />
            </div>{' '}
            {count > 0 ? (
              <ul role="listbox" id={`ember-power-select-options-${uid}`} className="ember-power-select-options">
                {' '}
                {results.map((o, i) => (
                  <li
                    key={o.id}
                    className="ember-power-select-option"
                    id={`${uid}-${i}`}
                    aria-selected="false"
                    aria-current={i === highlighted ? 'true' : 'false'}
                    data-option-index={i}
                    role="option"
                    onMouseUp={() => choose(o)}
                    onMouseOver={() => setHighlighted(i)}
                  >
                    {' '}
                    {o.compactVersion}{' '}
                  </li>
                ))}
              </ul>
            ) : (
              <ul role="listbox" id={`ember-power-select-options-${uid}`} className="ember-power-select-options">
                <li className="ember-power-select-option ember-power-select-option--no-matches-message" role="option">
                  No results found
                </li>
              </ul>
            )}{' '}
            <div role="status" aria-live="polite" aria-atomic="true" className="ember-power-select-visually-hidden">
              {' '}
              {count} {count === 1 ? 'result' : 'results'}{' '}
            </div>
          </div>,
          wormhole,
        )}
    </>
  );
}
