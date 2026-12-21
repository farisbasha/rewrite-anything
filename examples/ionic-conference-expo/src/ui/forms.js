// ion-input / ion-textarea (labelPlacement stacked, fill solid), ion-toggle, ion-checkbox, ion-radio (mode ios),
// ion-select, ion-button (solid, expand block), ion-chip in material design mode, @ionic/core 9.1.0.
import React from 'react';
import { Pressable, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme, rgba } from '../theme';
import { Icon, SHADOW, T, h, normalLineHeight, cssBorder } from './core';

/**
 * The field state Angular forms give the original (ng-valid / ng-touched, mirrored as ion-valid / ion-touched on the host
 * by @ionic/angular): `required` makes an empty field invalid; touched after the first blur or markAllAsTouched.
 * input.md.css: `--highlight-color` is the focused colour (primary), the valid colour (success) when `.ion-valid`, the
 * invalid colour (danger) when `.ion-touched.ion-invalid`; the border, the stacked label and the 2px highlight bar use it
 * when focused and valid, or touched and invalid.
 */
function fieldColors(theme, { focused, valid, touched }) {
  const invalidShown = touched && !valid;
  const highlight = invalidShown ? theme.danger : valid ? theme.success : theme.primary;
  const coloured = (focused && valid) || invalidShown;
  return {
    invalidShown,
    highlight,
    background: focused ? theme.fillFocusBackground : theme.fillBackground,
    border: coloured ? highlight : focused ? theme.fillFocusBorder : theme.fillBorder,
    label: invalidShown || focused ? highlight : theme.text,
  };
}

/** The stacked label: line-height normal of 1rem, `transform: translateY(50%) scale(0.75)` from the top left
 * (input.md.css `.label-floating .label-text-wrapper`, transform-origin left top). Hidden from accessibility like the
 * original's `aria-hidden` label wrapper (input.js renderLabel); the field itself carries the name. */
const StackedLabel = ({ text, color, nativeID }) =>
  h(
    View,
    // translateY(50%) on the wrapper, scale(0.75) from the top left on the text: Chrome reports the label's text node with
    // its glyph width and the transformed box (iteration 1: the port's node was the line's width, and clipped by its
    // untransformed parent, Android clips a node's bounds to its parent's)
    { importantForAccessibility: 'no-hide-descendants', style: { alignSelf: 'stretch', transform: [{ translateY: normalLineHeight(16) / 2 }] } },
    h(
      T,
      {
        // the field's labelling view: its text is the name TalkBack reads for the field
        nativeID,
        size: 16,
        color,
        numberOfLines: 1,
        style: { alignSelf: 'flex-start', transform: [{ scale: 0.75 }], transformOrigin: 'left top' },
      },
      text,
    ),
  );

/** .input-bottom / .textarea-bottom: padding 5px 16px 0, 0.75rem; the error text shows when touched and invalid. */
const Bottom = ({ error, theme }) =>
  h(
    View,
    { style: { paddingTop: 5, paddingHorizontal: 16 } },
    // the error text is the .error-text div's own text (not slotted): a static-text node as wide as its glyphs
    error ? h(T, { size: 12, color: theme.danger, accessibilityLiveRegion: 'assertive', style: { alignSelf: 'flex-start' } }, error) : null,
  );

const useField = (value, touchedOut) => {
  const [focused, setFocused] = React.useState(false);
  const [touched, setTouched] = React.useState(false);
  return {
    focused,
    touched: touched || !!touchedOut,
    valid: String(value ?? '').length > 0,
    onFocus: () => setFocused(true),
    onBlur: () => {
      setFocused(false);
      setTouched(true);
    },
  };
};

/** ion-input label="…" labelPlacement="stacked" fill="solid" required errorText="…" (login.html, signup.html). */
export const StackedInput = ({ label, value, onChangeText, secure, errorText, touched: touchedOut, autoCapitalize, autoCorrect, style }) => {
  const theme = useTheme();
  const ref = React.useRef(null);
  const f = useField(value, touchedOut);
  const c = fieldColors(theme, f);
  const labelId = React.useId();
  return h(
    View,
    { style },
    h(
      Pressable,
      {
        onPress: () => ref.current?.focus(),
        accessible: false,
        style: {
          minHeight: 56,
          paddingHorizontal: 16,
          backgroundColor: c.background,
          borderTopLeftRadius: 4,
          borderTopRightRadius: 4,
          borderBottomWidth: cssBorder(1),
          borderBottomColor: c.border,
        },
      },
      h(StackedLabel, { text: label, color: c.label, nativeID: labelId }),
      h(TextInput, {
        ref,
        value,
        onChangeText,
        secureTextEntry: !!secure,
        autoCapitalize: autoCapitalize ?? 'sentences',
        autoCorrect: autoCorrect ?? true,
        onFocus: f.onFocus,
        onBlur: f.onBlur,
        // named by its label, as the input is in Chrome, where the name is not the node's text: the node reads as its value
        // (iteration 2: the filled login fields were "Sam" and "••••••" in the original, "Username" and "Password" here)
        accessibilityLabelledBy: labelId,
        cursorColor: c.highlight,
        selectionColor: rgba(c.highlight, 0.4),
        underlineColorAndroid: 'transparent',
        style: {
          flex: 1,
          minHeight: 56 - normalLineHeight(16) - 1,
          padding: 0,
          margin: 0,
          fontSize: 16,
          color: theme.text,
          includeFontPadding: false,
          textAlignVertical: 'center',
        },
      }),
      f.focused
        ? h(View, { style: { position: 'absolute', left: 0, right: 0, bottom: -1, height: 2, backgroundColor: c.highlight } })
        : null,
    ),
    h(Bottom, { error: c.invalidShown ? errorText : null, theme }),
  );
};

/** ion-textarea labelPlacement="stacked" fill="solid" rows (support.html): the control has padding-bottom 6px, the
 * textarea margin-top 8px and a height of `rows` lines of line-height normal (textarea.md.css; Chrome sizes a textarea
 * by rows times its line height). */
export const StackedTextarea = ({ label, value, onChangeText, rows, errorText, touched: touchedOut, style }) => {
  const theme = useTheme();
  const ref = React.useRef(null);
  const f = useField(value, touchedOut);
  const c = fieldColors(theme, f);
  const labelId = React.useId();
  const line = normalLineHeight(16);
  return h(
    View,
    { style },
    h(
      Pressable,
      {
        onPress: () => ref.current?.focus(),
        accessible: false,
        style: {
          minHeight: 44,
          paddingHorizontal: 16,
          paddingBottom: 6,
          backgroundColor: c.background,
          borderTopLeftRadius: 4,
          borderTopRightRadius: 4,
          borderBottomWidth: cssBorder(1),
          borderBottomColor: c.border,
        },
      },
      h(StackedLabel, { text: label, color: c.label, nativeID: labelId }),
      h(TextInput, {
        ref,
        value,
        onChangeText,
        multiline: true,
        numberOfLines: rows,
        onFocus: f.onFocus,
        onBlur: f.onBlur,
        accessibilityLabelledBy: labelId,
        cursorColor: c.highlight,
        underlineColorAndroid: 'transparent',
        style: {
          marginTop: 8,
          height: rows * line,
          padding: 0,
          fontSize: 16,
          lineHeight: line,
          color: theme.text,
          includeFontPadding: false,
          textAlignVertical: 'top',
        },
      }),
      f.focused
        ? h(View, { style: { position: 'absolute', left: 0, right: 0, bottom: -1, height: 2, backgroundColor: c.highlight } })
        : null,
    ),
    h(Bottom, { error: c.invalidShown ? errorText : null, theme }),
  );
};

/** ion-toggle in an item, label placement start, justify unset (space-between): the label (margin 10px 0, margin-end
 * 16px) then a 36x14 track, radius 14, with a 20px round handle at its start, moved 16px when checked (toggle.md.css). */
export const ToggleRow = ({ label, checked, onChange }) => {
  const theme = useTheme();
  return h(
    Pressable,
    {
      onPress: () => onChange(!checked),
      accessibilityRole: 'switch',
      accessibilityLabel: label,
      accessibilityState: { checked },
      style: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch' },
    },
    h(View, { style: { marginVertical: 10, marginRight: 16, flexShrink: 1 } }, h(T, { size: 16, color: theme.text, numberOfLines: 1, importantForAccessibility: 'no' }, label)),
    h(
      View,
      {
        style: {
          width: 36,
          height: 14,
          borderRadius: 14,
          backgroundColor: checked ? theme.primaryRgba(0.5) : theme.textRgba(0.39),
        },
      },
      h(View, {
        style: {
          position: 'absolute',
          top: -3,
          left: checked ? 16 : 0,
          width: 20,
          height: 20,
          borderRadius: 10,
          backgroundColor: checked ? theme.primary : '#ffffff',
          boxShadow: SHADOW.button,
        },
      }),
    ),
  );
};

/** ion-checkbox in an item, label placement start, space-between: an 18px box (2px border, radius 2.25px) whose SVG
 * (viewBox 0 0 24 24, drawn in the 14px content box) has the md checkmark path, stroke-width 3 (checkbox.js
 * getSVGPath, checkbox.md.css). `vars`: the page's custom properties (schedule-filter.scss: transparent box and border,
 * primary checkmark). */
export const CheckboxRow = ({ label, checked, onChange, vars }) => {
  const theme = useTheme();
  const border = checked ? vars.borderColorChecked : vars.borderColor;
  const bg = checked ? vars.backgroundChecked : theme.itemBackground;
  return h(
    Pressable,
    {
      onPress: () => onChange(!checked),
      accessibilityRole: 'checkbox',
      accessibilityLabel: label,
      accessibilityState: { checked },
      style: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch' },
    },
    h(View, { style: { marginVertical: 10, marginRight: 16, flexShrink: 1 } }, h(T, { size: 16, color: theme.text, numberOfLines: 1, importantForAccessibility: 'no' }, label)),
    h(
      View,
      {
        style: {
          width: 18,
          height: 18,
          borderWidth: cssBorder(2),
          borderColor: border,
          borderRadius: 2.25,
          backgroundColor: bg,
          marginVertical: 10,
        },
      },
      checked
        ? h(
            Svg,
            { width: 14, height: 14, viewBox: '0 0 24 24' },
            h(Path, { d: 'M1.73,12.91 8.1,19.28 22.79,4.59', fill: 'none', stroke: vars.checkmark, strokeWidth: 3 }),
          )
        : null,
    ),
  );
};

/** ion-radio mode="ios" in an item, label placement start, justify space-between (app.component.html): the label
 * (margin 10px 0, margin-end 16px), then a 15x24 icon whose mark, when checked, is a box 33% x 50% with 2px right and bottom
 * borders, turned 45 degrees (radio.ios.css). */
export const RadioIosRow = ({ label, checked, onPress, weight }) => {
  const theme = useTheme();
  return h(
    Pressable,
    {
      onPress,
      accessibilityRole: 'radio',
      accessibilityLabel: label,
      accessibilityState: { checked },
      style: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch' },
    },
    h(View, { style: { marginVertical: 10, marginRight: 16, flexShrink: 1 } }, h(T, { size: 16, weight, color: theme.text, numberOfLines: 1, importantForAccessibility: 'no' }, label)),
    h(
      View,
      { style: { width: 15, height: 24, alignItems: 'center', justifyContent: 'center' } },
      checked
        ? h(View, {
            style: {
              width: 15 * 0.33,
              height: 12,
              borderRightWidth: cssBorder(2),
              borderBottomWidth: cssBorder(2),
              borderColor: theme.primary,
              transform: [{ rotate: '45deg' }],
            },
          })
        : null,
    ),
  );
};

/** ion-select label="Location" in an item, label placement start, interface alert: the label (margin-end 16px) at the
 * start, the selected text and the caret-down-sharp icon (0.8125rem wide, margin-start 4px, --ion-text-color-step-500) at
 * the end (select.md.css). One accessible button named "<label>, <text>" (select.js ariaLabel). */
export const SelectRow = ({ label, text, onPress }) => {
  const theme = useTheme();
  return h(
    Pressable,
    {
      onPress,
      accessibilityRole: 'button',
      accessibilityLabel: `${label}, ${text}`,
      // ion-select: min-height 44px (select.scss), centred in the 48px item (item.scss `align-items: center`, inherited)
      style: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'center' },
    },
    h(View, { importantForAccessibility: 'no-hide-descendants', style: { marginRight: 16 } }, h(T, { size: 16, color: theme.text, numberOfLines: 1 }, label)),
    h(
      View,
      { importantForAccessibility: 'no-hide-descendants', style: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 } },
      h(T, { size: 16, color: theme.text, numberOfLines: 1 }, text),
      h(View, { style: { marginLeft: 4, width: 13, height: 16, alignItems: 'center', justifyContent: 'center' } }, h(Icon, { name: 'caret-down-sharp', size: 13, color: theme.selectIcon })),
    ),
  );
};

/** ion-button expand="block" (fill solid): margin 4px 2px, min-height 36px, padding 8px 1.1em, radius 4px, 0.875rem,
 * weight 500, letter-spacing 0.06em, uppercase, the solid shadow (button.md.css); `color`: an ion-color (primary is the
 * default, `light` for Signup). */
export const BlockButton = ({ text, onPress, color = 'primary', style }) => {
  const theme = useTheme();
  const bg = color === 'light' ? theme.light : theme.primary;
  const fg = color === 'light' ? theme.lightContrast : theme.primaryContrast;
  const label = text.toUpperCase();
  return h(
    Pressable,
    {
      onPress,
      accessibilityRole: 'button',
      accessibilityLabel: label,
      android_ripple: { color: rgba(fg === '#000000' ? '#000000' : '#ffffff', 0.16), foreground: true },
      style: [
        {
          marginVertical: 4,
          marginHorizontal: 2,
          minHeight: 36,
          paddingVertical: 8,
          paddingHorizontal: 15.4,
          borderRadius: 4,
          backgroundColor: bg,
          boxShadow: SHADOW.button,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ],
    },
    h(T, { size: 14, lineHeight: 14, weight: 500, color: fg, importantForAccessibility: 'no', style: { letterSpacing: 0.84 } }, label),
  );
};

/** ion-chip md with an ion-color: background rgba(base, 0.08), colour the shade, radius 16px, padding 6px 12px,
 * margin 4px, min-height 32px, 0.875rem; its first icon 1.43em (20px) with margins -4px 8px -4px -4px (chip.md.css).
 * The aria-label stays on the chip (chip.js renders no inner button). */
export const Chip = ({ icon, text, base, shade, label, onPress }) =>
  h(
    Pressable,
    {
      onPress,
      accessibilityRole: 'button',
      accessibilityLabel: label,
      android_ripple: { color: rgba(shade, 0.16), foreground: true },
      style: {
        margin: 4,
        minHeight: 32,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: rgba(base, 0.08),
        flexDirection: 'row',
        alignItems: 'center',
      },
    },
    h(Icon, { name: icon, size: 20, color: shade, style: { marginLeft: -4, marginRight: 8, marginVertical: -4 } }),
    h(T, { size: 14, color: shade, importantForAccessibility: 'no' }, text),
  );
