// ion-list, ion-list-header, ion-item, ion-label, ion-item-divider in material design mode (list.md.css,
// list-header.md.css, item.md.css, label.md.css, item-divider.md.css of @ionic/core 9.1.0).
import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme';
import { Icon, T, h, cssBorder } from './core';

const ListLines = React.createContext('default');

/** ion-list md: padding 8px 0, background var(--ion-item-background, var(--ion-background-color, #fff)); `inset`:
 * margin 16px, radius 2px. `lines` sets each item's borders (list.md.css .list-md-lines-*). */
export const List = ({ lines = 'default', inset, style, children, background }) => {
  const theme = useTheme();
  return h(
    ListLines.Provider,
    { value: lines },
    h(
      View,
      {
        style: [
          { paddingVertical: 8, backgroundColor: background ?? theme.itemBackground },
          inset ? { margin: 16, borderRadius: 2, overflow: 'hidden' } : null,
          style,
        ],
      },
      children,
    ),
  );
};

/** ion-list-header md: min-height 45px, padding-left 16px, 0.875rem, colour --ion-text-color (list-header.md.css). */
export const ListHeader = ({ children, minHeight = 45, paddingLeft = 16, paddingRight = 0, textStyle, color, style }) => {
  const theme = useTheme();
  return h(
    View,
    // the text sits straight in .list-header-inner (flex 1, min-height inherit), the box Chrome reports under its name
    { style: [{ minHeight, paddingLeft, paddingRight, flexDirection: 'row', alignItems: 'stretch' }, style] },
    h(T, { size: 14, color: color ?? theme.text, style: [{ flex: 1 }, textStyle] }, children),
  );
};

/**
 * ion-item md: padding-start 16px, inner padding-end 16px, min-height 48px, 1rem, colour --ion-item-color /
 * --ion-text-color (item.md.css). Borders: the default is an inner bottom border from the padding-start to the edge
 * (`--inner-border-width: 0 0 1px 0`); `full` a bottom border across the item; `none` no border. The inner box has the
 * item's min-height (`min-height: inherit`), so a `full` item is 49px and a default one 48px.
 * `onPress` makes it clickable (an <a> or <button> in the original). `last`: the last item of an inset list has no border
 * (list.md.css `.list-md.list-inset ion-item:not(:only-of-type):last-of-type`).
 */
export const Item = ({
  onPress,
  lines: ownLines,
  start,
  end,
  children,
  minHeight = 48,
  paddingStart = 16,
  innerPaddingEnd = 16,
  background,
  color,
  style,
  borderRadius,
  marginRight,
  accessibilityLabel,
  accessibilityRole,
  accessibilityState,
  hideChildren,
  last,
  rippleColor,
}) => {
  const theme = useTheme();
  const listLines = React.useContext(ListLines);
  const lines = ownLines ?? listLines;
  const full = lines === 'full';
  const inner = (lines === 'default' || lines === 'inset') && !last;
  const outerStyle = [
    {
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: paddingStart,
      minHeight,
      backgroundColor: background ?? theme.itemBackground,
    },
    full ? { borderBottomWidth: cssBorder(1), borderBottomColor: theme.itemBorder } : null,
    borderRadius ? { borderTopRightRadius: borderRadius, borderBottomRightRadius: borderRadius, overflow: 'hidden' } : null,
    marginRight ? { marginRight } : null,
    style,
  ];
  const content = [
    start ?? null,
    h(
      View,
      {
        key: 'inner',
        style: [
          { flex: 1, flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', minHeight, paddingRight: innerPaddingEnd },
          inner ? { borderBottomWidth: cssBorder(1), borderBottomColor: theme.itemBorder } : null,
        ],
        ...(hideChildren ? { importantForAccessibility: 'no-hide-descendants' } : null),
      },
      h(ItemColor.Provider, { value: color ?? theme.text }, children),
      end ?? null,
    ),
  ];
  const a11y = {
    // a clickable ion-item (an <a> or <button> inside) is named from its contents in Chrome (accessible name from
    // content, img alt included), one node over the whole item, the texts below it as well (iteration 1: the schedule
    // rows and the speaker card headers were missing from the port's tree)
    accessibilityLabel: accessibilityLabel ?? (onPress ? textOf([start, children, end]) || undefined : undefined),
    accessibilityRole,
    accessibilityState,
  };
  if (onPress) {
    return h(
      Pressable,
      {
        onPress,
        android_ripple: { color: rippleColor ?? 'rgba(127,127,127,0.16)', foreground: true },
        accessible: true,
        ...a11y,
        style: outerStyle,
      },
      content,
    );
  }
  return h(View, { style: outerStyle, ...(accessibilityLabel ? { accessible: true, ...a11y } : null) }, content);
};

/** The text of a React subtree the way an accessible name from content reads it: strings in order, an accessible
 * element's own label (an img's alt) in place of its subtree, joined by single spaces. */
export function textOf(node) {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node).replace(/\s+/g, ' ').trim();
  if (Array.isArray(node)) return node.map(textOf).filter(Boolean).join(' ');
  const props = node.props ?? {};
  if (props.importantForAccessibility === 'no-hide-descendants') return '';
  if (props.accessible && props.accessibilityLabel) return props.accessibilityLabel;
  // a labelled ion-icon (aria-label, as the schedule's favourite star): Chrome adds it to the item's name
  if (node.type === Icon) return props.label ?? '';
  return textOf(props.children);
}

const ItemColor = React.createContext('#000');
export const useItemColor = () => React.useContext(ItemColor);

/** ion-label in an item: margin 10px 0, flex 1 (item.md.css `::slotted(ion-label)`), colour inherited from the item or
 * the label's own `color` (ion-color base). */
export const Label = ({ children, style, color }) => {
  const itemColor = useItemColor();
  return h(ItemColor.Provider, { value: color ?? itemColor }, h(View, { style: [{ flex: 1, marginVertical: 10 }, style] }, children));
};

/** Text directly in an item or label: inherits the item's 1rem and colour, line-height normal. */
export const LabelText = ({ children, size = 16, color, weight, style, ...rest }) => {
  const itemColor = useItemColor();
  return h(T, { size, color: color ?? itemColor, weight, style, ...rest }, children);
};

/** label.md.css `::slotted(*) h3`: margin 2px 0, 0.875rem, weight normal, line-height normal. */
export const LabelH3 = ({ children, style, ...rest }) => {
  const itemColor = useItemColor();
  return h(T, { size: 14, color: itemColor, style: [{ marginVertical: 2 }, style], ...rest }, children);
};

/** label.md.css `::slotted(*) p`: margin 0 0 2px, 0.875rem, line-height 1.25rem, colour --ion-text-color-step-400. */
export const LabelP = ({ children, style, size = 14, ...rest }) => {
  const theme = useTheme();
  return h(T, { size, lineHeight: 20, color: theme.labelP, style: [{ marginBottom: 2 }, style], ...rest }, children);
};

/** ion-item-divider md: min-height 30px, padding-start 16px, inner padding-end 16px, background
 * --ion-background-color, colour --ion-text-color-step-600, 0.875rem, a 1px bottom border; its label margin 13px 0 10px
 * (item-divider.md.css). */
export const ItemDivider = ({ children }) => {
  const theme = useTheme();
  return h(
    View,
    {
      style: {
        minHeight: 30,
        paddingLeft: 16,
        paddingRight: 16,
        backgroundColor: theme.background,
        borderBottomWidth: cssBorder(1),
        borderBottomColor: theme.itemBorder,
        flexDirection: 'row',
        alignItems: 'center',
      },
    },
    // the divider's ion-label text is a static-text node as wide as its glyphs (inline text in a generic element)
    h(View, { style: { flex: 1, marginTop: 13, marginBottom: 10 } }, h(T, { size: 14, color: theme.dividerColor, style: { alignSelf: 'flex-start' } }, children)),
  );
};
