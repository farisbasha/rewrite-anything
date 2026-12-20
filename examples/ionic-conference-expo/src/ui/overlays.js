// The overlay controllers the pages use (ModalController, PopoverController, ToastController, AlertController,
// ActionSheetController, LoadingController) in material design mode, drawn over the app inside the same root view
// (Ionic appends overlays to ion-app). Every overlay but a toast hides the page from accessibility while it is open
// (utils/overlays.js setRootAriaHidden; a toast is skipped, `el.tagName !== 'ION-TOAST'`).
import React from 'react';
import { ActivityIndicator, BackHandler, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useTheme } from '../theme';
import { SHADOW, T, h, cssBorder } from './core';

/**
 * The window an open overlay or the open menu is drawn in. While one is open Ionic takes the page out of the
 * accessibility tree: `aria-hidden="true"` on the view container for every overlay but a toast (utils/overlays.js
 * applyRootLock / setRootAriaHidden) and on the menu's content element (menu/menu.js, `contentEl.setAttribute('aria-hidden',
 * 'true')`), and Chrome leaves aria-hidden nodes out of the tree it gives Android. `importantForAccessibility` only hides
 * views from services that skip unimportant views; a uiautomator dump (FLAG_INCLUDE_NOT_IMPORTANT_VIEWS) still lists them,
 * after the overlay when their bounds tie (ViewGroup.ViewLocationHolder.compareTo). A separate window does what the
 * WebView does: the active window's tree holds the overlay alone, the page stays visible under it. Transparent, no
 * animation of its own, drawn over both system bars, with the overlay laid out in the same area as the page (`area`: the
 * root view's insets). Back goes to `onRequestClose` (a dialog window takes the key before BackHandler). (Iteration 1, run
 * 50677401026: the menu and the filter modal were missing from the port's element tree, the page under them was there.)
 */
export function OverlayWindow({ area, onRequestClose, children }) {
  return h(
    Modal,
    { visible: true, transparent: true, animationType: 'none', statusBarTranslucent: true, navigationBarTranslucent: true, onRequestClose },
    // the area is still the WebView, named by the document <title> (src/index.html), as in the page's window
    h(View, { accessibilityLabel: 'Ionic Conference App', collapsable: false, style: { position: 'absolute', top: area.top, left: area.left, right: area.right, bottom: area.bottom, overflow: 'hidden' } }, children),
  );
}

const OverlayContext = React.createContext(null);
export const useOverlays = () => React.useContext(OverlayContext);

let nextId = 1;

export function OverlayProvider({ children, renderApp, area }) {
  const [stack, setStack] = React.useState([]);
  const stackRef = React.useRef(stack);
  stackRef.current = stack;

  const remove = React.useCallback((id) => setStack((s) => s.filter((o) => o.id !== id)), []);

  const present = React.useCallback(
    (kind, props = {}) => {
      const id = nextId++;
      let resolveDismiss;
      const onDidDismiss = new Promise((r) => {
        resolveDismiss = r;
      });
      const overlay = {
        id,
        kind,
        props,
        dismiss: (data, role) => {
          remove(id);
          resolveDismiss({ data, role });
          return true;
        },
        onDidDismiss,
      };
      setStack((s) => [...s, overlay]);
      if (props.duration) setTimeout(() => overlay.dismiss(undefined, 'timeout'), props.duration);
      return overlay;
    },
    [remove],
  );

  // hardware back closes the top overlay (Ionic's overlay back-button handler, priority 100); while the overlay window
  // is open the key reaches it through onRequestClose
  const backTop = React.useCallback(() => {
    const top = [...stackRef.current].reverse().find((o) => o.kind !== 'toast' && o.kind !== 'loading');
    if (!top) return false;
    top.dismiss(undefined, 'backdrop');
    return true;
  }, []);
  React.useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', backTop);
    return () => sub.remove();
  }, [backTop]);

  const api = React.useMemo(
    () => ({
      present,
      dismissToasts: () => stackRef.current.filter((o) => o.kind === 'toast').forEach((o) => o.dismiss()),
      topToast: () => stackRef.current.find((o) => o.kind === 'toast'),
    }),
    [present],
  );
  const blocking = stack.some((o) => o.kind !== 'toast');

  return h(
    OverlayContext.Provider,
    { value: api },
    renderApp(blocking, children),
    // a toast leaves the page in the tree (Ionic skips ION-TOAST), so it stays in the page's window
    stack.filter((o) => o.kind === 'toast').map((o) => h(OverlayView, { key: o.id, overlay: o })),
    blocking
      ? h(
          OverlayWindow,
          { key: 'overlays', area, onRequestClose: backTop },
          stack.filter((o) => o.kind !== 'toast').map((o) => h(OverlayView, { key: o.id, overlay: o })),
        )
      : null,
  );
}

const Backdrop = ({ opacity, onPress }) =>
  h(Pressable, {
    onPress,
    accessible: false,
    importantForAccessibility: 'no',
    style: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: `rgba(0, 0, 0, ${opacity})` },
  });

function OverlayView({ overlay }) {
  const theme = useTheme();
  const { kind, props, dismiss } = overlay;
  const fill = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 };
  if (kind === 'modal') {
    // modal.md.css: full screen, --background var(--ion-background-color)
    const C = props.component;
    return h(View, { style: [fill, { backgroundColor: theme.background }] }, h(C, { ...props.componentProps, dismiss }));
  }
  if (kind === 'popover') {
    // popover.md.css: --width 250px, radius 4px, the md shadow, backdrop 0.32; placed under its trigger, start-aligned,
    // kept 12px inside the window (popover/animations/md.enter.js, utils.js calculateWindowAdjustment)
    const C = props.component;
    const { anchor, viewport } = props;
    const width = 250;
    let left = anchor.x;
    if (left + width + 12 > viewport.width) left = viewport.width - width - 12;
    if (left < 12) left = 12;
    const top = anchor.y + anchor.height;
    return h(
      View,
      { style: fill },
      h(Backdrop, { opacity: 0.32, onPress: () => dismiss(undefined, 'backdrop') }),
      h(
        View,
        {
          style: {
            position: 'absolute',
            top,
            left,
            width,
            maxHeight: viewport.height * 0.9,
            borderRadius: 4,
            backgroundColor: theme.background,
            boxShadow: SHADOW.popover,
            overflow: 'hidden',
          },
        },
        h(C, { ...props.componentProps, dismiss }),
      ),
    );
  }
  if (kind === 'toast') {
    // toast.md.css: 8px from the start, end and bottom (animations/utils.js getAnimationPosition -8px), radius 4px,
    // --background --ion-background-color-step-800 (#333333), --color --ion-text-color-step-950 (#f2f2f2), content
    // padding 14px 16px, 0.875rem, message line-height 1.25rem
    return h(
      View,
      { pointerEvents: 'box-none', style: fill },
      h(
        View,
        {
          accessibilityLiveRegion: 'polite',
          style: {
            position: 'absolute',
            left: 8,
            right: 8,
            bottom: 8,
            borderRadius: 4,
            backgroundColor: theme.dark ? '#d0d0d0' : '#333333',
            boxShadow: SHADOW.fab,
            paddingVertical: 14,
            paddingHorizontal: 16,
            flexDirection: 'row',
            alignItems: 'center',
          },
        },
        h(
          View,
          { style: { flex: 1 } },
          props.header ? h(T, { size: 14, lineHeight: 20, weight: 500, color: theme.dark ? '#1e1e1e' : '#f2f2f2', style: { marginBottom: 2 } }, props.header) : null,
          props.message ? h(T, { size: 14, lineHeight: 20, color: theme.dark ? '#1e1e1e' : '#f2f2f2' }, props.message) : null,
        ),
        (props.buttons ?? []).map((b, i) =>
          h(
            Pressable,
            { key: i, onPress: () => dismiss(undefined, b.role), accessibilityRole: 'button', accessibilityLabel: b.text.toUpperCase(), style: { paddingHorizontal: 8, paddingVertical: 10, marginRight: -8 } },
            h(T, { size: 14, weight: 500, color: theme.primary, style: { letterSpacing: 0.84 }, importantForAccessibility: 'no' }, b.text.toUpperCase()),
          ),
        ),
      ),
    );
  }
  if (kind === 'alert') return h(AlertView, { overlay, theme, fill });
  if (kind === 'actionSheet') {
    // action-sheet.md.css: a sheet at the bottom, title padding 20px 16px 17px (min-height 60px), buttons 52px high,
    // padding 12px 16px, 1rem, --button-color --ion-text-color-step-150 (#262626)
    const buttonColor = theme.dark ? '#dbdbdb' : '#262626';
    return h(
      View,
      { style: fill },
      h(Backdrop, { opacity: 0.32, onPress: () => dismiss(undefined, 'backdrop') }),
      h(
        View,
        { style: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: theme.background, paddingVertical: 8 } },
        props.header
          ? h(View, { style: { paddingTop: 20, paddingBottom: 17, paddingHorizontal: 16, minHeight: 60 } }, h(T, { size: 16, color: theme.textRgba(0.54) }, props.header))
          : null,
        props.buttons.map((b, i) =>
          h(
            Pressable,
            {
              key: i,
              accessibilityRole: 'button',
              accessibilityLabel: b.text,
              android_ripple: { color: 'rgba(127,127,127,0.16)' },
              onPress: () => {
                b.handler?.();
                dismiss(undefined, b.role);
              },
              style: { minHeight: 52, paddingVertical: 12, paddingHorizontal: 16, justifyContent: 'center' },
            },
            h(T, { size: 16, color: buttonColor, importantForAccessibility: 'no' }, b.text),
          ),
        ),
      ),
    );
  }
  if (kind === 'loading') {
    // loading.md.css: --background --ion-background-color-step-50 (#f2f2f2), radius 2px, padding 24px, max-width 280px,
    // 0.875rem, colour --ion-text-color-step-150; the spinner (crescent in md) in --spinner-color, the message 16px after it
    return h(
      View,
      { style: [fill, { alignItems: 'center', justifyContent: 'center' }] },
      h(Backdrop, { opacity: 0.32 }),
      h(
        View,
        {
          style: {
            maxWidth: 280,
            padding: 24,
            borderRadius: 2,
            backgroundColor: theme.fillBackground,
            boxShadow: '0 16px 20px rgba(0, 0, 0, 0.4)',
            flexDirection: 'row',
            alignItems: 'center',
          },
        },
        h(ActivityIndicator, { color: theme.primary, size: 28 }),
        h(T, { size: 14, color: theme.dark ? '#dbdbdb' : '#262626', style: { marginLeft: 16 } }, props.message),
      ),
    );
  }
  return null;
}

/** alert.md.css: 250 to 280px wide, radius 4px, the alert shadow; head padding 20px 24px 15px, title 1.25rem weight 500;
 * message padding 0 24px 20px, 1rem, --ion-text-color-step-450; inputs padding 10px 0, margin 5px 0, 1px bottom border;
 * buttons in a row at the end, padding 10px, margin-end 8px, 0.875rem weight 500 uppercase in the primary colour. */
function AlertView({ overlay, theme, fill }) {
  const { props, dismiss } = overlay;
  const [values, setValues] = React.useState(() => Object.fromEntries((props.inputs ?? []).map((i) => [i.name, i.value ?? ''])));
  // alert.js buttonClick: a cancel button always dismisses; another stays open when its handler returns false
  const press = (b) => {
    if (b.role === 'cancel') {
      b.handler?.(values);
      dismiss(values, b.role);
      return;
    }
    const keep = b.handler ? b.handler(values) === false : false;
    if (!keep) dismiss(values, b.role);
  };
  return h(
    View,
    { style: [fill, { alignItems: 'center', justifyContent: 'center' }] },
    h(Backdrop, { opacity: 0.32, onPress: () => dismiss(undefined, 'backdrop') }),
    h(
      View,
      {
        accessibilityViewIsModal: true,
        style: { minWidth: 250, maxWidth: 280, borderRadius: 4, backgroundColor: theme.background, boxShadow: SHADOW.alert },
      },
      h(View, { style: { paddingTop: 20, paddingBottom: 15, paddingHorizontal: 24 } }, h(T, { size: 20, weight: 500, color: theme.text }, props.header)),
      props.message ? h(View, { style: { paddingHorizontal: 24, paddingBottom: 20 } }, h(T, { size: 16, color: theme.cardColor }, props.message)) : null,
      props.inputs
        ? h(
            ScrollView,
            { style: { paddingHorizontal: 24, paddingBottom: 20 } },
            props.inputs.map((inp) =>
              h(TextInput, {
                key: inp.name,
                value: values[inp.name],
                placeholder: inp.placeholder,
                placeholderTextColor: theme.textRgba(0.6),
                accessibilityLabel: inp.placeholder,
                onChangeText: (v) => setValues((s) => ({ ...s, [inp.name]: v })),
                style: { paddingVertical: 10, paddingHorizontal: 0, marginVertical: 5, fontSize: 14, color: theme.text, borderBottomWidth: cssBorder(1), borderBottomColor: theme.dark ? '#363636' : '#d9d9d9' },
              }),
            ),
          )
        : null,
      h(
        View,
        { style: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap-reverse', padding: 8 } },
        props.buttons.map((b, i) => {
          const btn = typeof b === 'string' ? { text: b } : b;
          return h(
            Pressable,
            { key: i, onPress: () => press(btn), accessibilityRole: 'button', accessibilityLabel: btn.text.toUpperCase(), style: { padding: 10, marginRight: 8, borderRadius: 2 } },
            h(T, { size: 14, lineHeight: 20, weight: 500, color: theme.primary, importantForAccessibility: 'no' }, btn.text.toUpperCase()),
          );
        }),
      ),
    ),
  );
}
