// pages/schedule/schedule.html, schedule.scss, schedule.ts (material design branch: `ios` is false on Android)
import { useFocusEffect } from '@react-navigation/native';
import React from 'react';
import { Animated, PanResponder, Pressable, TextInput, View } from 'react-native';
import { useMenu } from '../AppMenu';
import { navigateByUrl } from '../nav';
import { defect } from '../rwaDefect';
import { onRwaPress } from '../rwaRoute';
import { getTimeline, getTracks } from '../services/conference';
import { addFavorite, hasFavorite, onFavoritesChange, removeFavorite } from '../services/user';
import { trackColor, useTheme } from '../theme';
import { Icon, SHADOW, T, h, cssBorder } from '../ui/core';
import { Item, ItemDivider, LabelH3, LabelP, List, ListHeader } from '../ui/list';
import { useOverlays } from '../ui/overlays';
import { Content, Page, useTabInset } from '../ui/page';
import { Header, MenuButtonView, Title, Toolbar, ToolbarIconButton } from '../ui/toolbar';
import ScheduleFilterPage from './ScheduleFilter';

/** schedule.scss .filter-chip: 32px high, padding 0 12px (8px at the start when selected), radius 16px, background
 * rgb(text, 0.12), colour rgb(text, 0.87), 14px, gap 4px, icons 18px; selected: rgb(primary, 0.12) and primary. A
 * <button> keeps normalize.css's line-height 1. */
const FilterChip = ({ selected, text, caret, onPress, label, pressed }) => {
  const theme = useTheme();
  const color = selected ? theme.primary : theme.textRgba(0.87);
  return h(
    Pressable,
    {
      onPress,
      accessibilityRole: 'button',
      accessibilityLabel: label,
      accessibilityState: pressed === undefined ? undefined : { selected: pressed },
      android_ripple: { color: 'rgba(127,127,127,0.16)', foreground: true },
      style: {
        height: 32,
        paddingLeft: selected ? 8 : 12,
        paddingRight: 12,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: selected ? theme.primaryRgba(0.12) : theme.textRgba(0.12),
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
      },
    },
    selected ? h(Icon, { name: 'checkmark', size: 18, color }) : null,
    h(T, { size: 14, lineHeight: 14, color, importantForAccessibility: 'no' }, text),
    caret ? h(Icon, { name: 'caret-down', size: 18, color }) : null,
  );
};

/** One session: an ion-item (routerLink) whose label has a 2px start border in the colour of its first track and 10px
 * padding (schedule.scss), an h3 name and a p "start — end: location"; a 16px warning star when it is a favourite. */
const SessionRow = ({ session, onPress }) => {
  const theme = useTheme();
  const track = session.tracks[0];
  // d01-track-bar: Ionic Tooling's bar in the Ionic colour
  const bar = defect('d01-track-bar') && session.name === 'Ionic Tooling' ? theme.tracks.ionic : trackColor(theme, track);
  const dash = defect('d02-time-dash') ? '-' : '\u2014';
  return h(Item, {
    onPress,
    accessibilityRole: 'link',
    end: hasFavorite(session.name)
      ? h(Icon, { name: 'star', size: 16, color: theme.warning, label: 'Favorite', style: { marginVertical: 12, marginLeft: 16 } })
      : null,
    children: h(
      View,
      { style: { flex: 1, marginVertical: 10, paddingLeft: 10, borderLeftWidth: cssBorder(2), borderLeftColor: bar } },
      h(LabelH3, null, session.name),
      h(LabelP, null, `${session.timeStart} ${dash} ${session.timeEnd}: ${session.location}`),
    ),
  });
};

/** ion-item-sliding with its end ion-item-options: a swipe towards the start uncovers one option (ion-item-option md:
 * 0.875rem, weight 500, uppercase, padding 0 0.7em, the option's colour): "Favorite" (color favorite), or "Remove"
 * (color danger) while only favourites are shown. */
const SlidingSession = ({ session, favoritesOnly, onPress, overlays }) => {
  const theme = useTheme();
  const x = React.useRef(new Animated.Value(0)).current;
  const [optionWidth, setOptionWidth] = React.useState(0);
  // ion-item-options is display: none until the item slides (item-options.css)
  const [active, setActive] = React.useState(false);
  const widthRef = React.useRef(0);
  widthRef.current = optionWidth;
  const close = () => Animated.timing(x, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setActive(false));
  const responder = React.useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderGrant: () => setActive(true),
        onPanResponderMove: (_, g) => x.setValue(Math.max(-widthRef.current, Math.min(0, g.dx))),
        onPanResponderRelease: (_, g) => {
          const open = g.dx < -widthRef.current / 2;
          Animated.timing(x, { toValue: open ? -widthRef.current : 0, duration: 200, useNativeDriver: true }).start(() => {
            if (!open) setActive(false);
          });
        },
      }),
    [],
  );
  const removeFav = (title) => {
    overlays.present('alert', {
      header: title,
      message: 'Would you like to remove this session from your favorites?',
      buttons: [
        { text: 'Cancel', handler: close },
        {
          text: 'Remove',
          handler: () => {
            removeFavorite(session.name);
            close();
          },
        },
      ],
    });
  };
  const addFav = () => {
    if (hasFavorite(session.name)) {
      removeFav('Favorite already added');
      return;
    }
    addFavorite(session.name);
    close();
    overlays.present('toast', {
      header: `${session.name} was successfully added as a favorite.`,
      duration: 3000,
      buttons: [{ text: 'Close', role: 'cancel' }],
    });
  };
  const option = favoritesOnly ? ['Remove', theme.danger, theme.dark ? '#000000' : '#ffffff', () => removeFav('Remove Favorite')] : ['Favorite', theme.favorite, '#ffffff', addFav];
  return h(
    View,
    { style: { overflow: 'hidden' } },
    h(
      View,
      {
        style: { position: 'absolute', top: 0, bottom: 0, right: 0, flexDirection: 'row', opacity: active ? 1 : 0 },
        ...(active ? null : { importantForAccessibility: 'no-hide-descendants' }),
        onLayout: (e) => setOptionWidth(e.nativeEvent.layout.width),
      },
      h(
        Pressable,
        { onPress: option[3], accessibilityRole: 'button', accessibilityLabel: option[0].toUpperCase(), style: { backgroundColor: option[1], paddingHorizontal: 9.8, justifyContent: 'center' } },
        h(T, { size: 14, weight: 500, color: option[2], importantForAccessibility: 'no' }, option[0].toUpperCase()),
      ),
    ),
    h(Animated.View, { ...responder.panHandlers, style: { transform: [{ translateX: x }] } }, h(SessionRow, { session, onPress })),
  );
};

/** ion-fab vertical="bottom" horizontal="end" slot="fixed": 10px from the content's end and bottom (fab.css); a 56px
 * fab-button (fab-button.md.css) with schedule.scss's --background --ion-background-color-step-150 and primary colour;
 * its list opens above it with 40px buttons (margin 8px) in the social colours. */
function ShareFab() {
  const tabInset = useTabInset();
  const theme = useTheme();
  const overlays = useOverlays();
  const [open, setOpen] = React.useState(false);
  const openSocial = (network) => {
    setOpen(false);
    overlays.present('loading', { message: `Posting to ${network}`, duration: 1000 });
  };
  const social = [
    ['Vimeo', 'logo-vimeo', theme.vimeo],
    ['Instagram', 'logo-instagram', theme.instagram],
    ['Twitter', 'logo-twitter', theme.twitter],
    ['Facebook', 'logo-facebook', theme.facebook],
  ];
  return h(
    View,
    // ion-fab slot="fixed" sits in the ion-content host box, which ends at the tab bar (only the scroll element runs under it)
    { pointerEvents: 'box-none', style: { position: 'absolute', right: 10, bottom: 10 + tabInset, alignItems: 'center' } },
    open
      ? h(
          View,
          { style: { alignItems: 'center', marginBottom: 2 } },
          [...social].reverse().map(([name, icon, color]) =>
            h(
              Pressable,
              {
                key: name,
                onPress: () => openSocial(name),
                accessibilityRole: 'button',
                accessibilityLabel: name,
                style: { width: 40, height: 40, margin: 8, borderRadius: 20, backgroundColor: color, boxShadow: SHADOW.fab, alignItems: 'center', justifyContent: 'center' },
              },
              h(Icon, { name: icon, size: 18, color: '#ffffff' }),
            ),
          ),
        )
      : null,
    h(
      Pressable,
      {
        onPress: () => setOpen((o) => !o),
        accessibilityRole: 'button',
        accessibilityLabel: 'Share',
        style: { width: 56, height: 56, borderRadius: 28, backgroundColor: theme.fabBackground, boxShadow: SHADOW.fab, alignItems: 'center', justifyContent: 'center' },
      },
      h(Icon, { name: open ? 'close' : 'share-social', size: 24, color: theme.primary }),
    ),
  );
}

export default function SchedulePage({ navigation }) {
  const theme = useTheme();
  const menu = useMenu();
  const overlays = useOverlays();
  const [queryText, setQueryText] = React.useState('');
  const [showSearchbar, setShowSearchbar] = React.useState(false);
  const [favoritesOnly, setFavoritesOnly] = React.useState(false);
  const [excludeTrackNames, setExcludeTrackNames] = React.useState([]);
  const [, setTick] = React.useState(0);
  const trackNames = React.useMemo(() => getTracks().map((t) => t.name), []);

  // getTimeline mutates the cached day; recomputed on every render from the current filters
  const day = getTimeline(0, queryText, excludeTrackNames, favoritesOnly);
  const shownSessions = day.shownSessions ?? 0;

  // ionViewWillEnter: favourites may have changed on the session page
  useFocusEffect(React.useCallback(() => setTick((t) => t + 1), []));
  React.useEffect(() => onFavoritesChange(() => setTick((t) => t + 1)), []);

  const trackSummary = (() => {
    const shown = trackNames.filter((name) => !excludeTrackNames.includes(name));
    if (shown.length === 1) return shown[0];
    return `${shown.length} of ${trackNames.length} Tracks`;
  })();

  const presentFilter = React.useCallback(() => {
    const modal = overlays.present('modal', {
      component: ScheduleFilterPage,
      componentProps: { excludedTracks: excludeTrackNames, favoritesOnly },
    });
    modal.onDidDismiss.then(({ data }) => {
      if (data) {
        setExcludeTrackNames(data.excludedTracks);
        setFavoritesOnly(data.favoritesOnly);
      }
    });
  }, [overlays, excludeTrackNames, favoritesOnly]);
  React.useEffect(() => onRwaPress('schedule-filter', presentFilter), [presentFilter]);

  const cancelSearch = () => {
    setShowSearchbar(false);
    setQueryText('');
  };

  const toolbar = showSearchbar
    ? // ion-searchbar showCancelButton="always" (md: the cancel button is a back arrow at the start)
      h(
        Toolbar,
        null,
        h(
          View,
          { style: { flexDirection: 'row', alignItems: 'center', margin: 8, height: 40, borderRadius: 2, backgroundColor: theme.background, boxShadow: SHADOW.button } },
          h(Pressable, { onPress: cancelSearch, accessibilityRole: 'button', accessibilityLabel: 'cancel', style: { width: 48, height: 40, alignItems: 'center', justifyContent: 'center' } }, h(Icon, { name: 'arrow-back-sharp', size: 21, color: theme.toolbarColor })),
          h(TextInput, { autoFocus: true, value: queryText, onChangeText: setQueryText, placeholder: 'Search', placeholderTextColor: theme.textRgba(0.6), style: { flex: 1, fontSize: 16, padding: 0, color: theme.text } }),
        ),
      )
    : h(
        Toolbar,
        {
          start: h(MenuButtonView, { onPress: menu.open }),
          end: [
            h(ToolbarIconButton, { key: 's', icon: 'search', label: 'Search', onPress: () => setShowSearchbar(true) }),
            h(ToolbarIconButton, { key: 'f', icon: 'options', label: 'Filter', iconInSpan: true, onPress: presentFilter }),
          ],
        },
        h(Title, null, 'Schedule'),
      );

  const favChipSelected = favoritesOnly || defect('d03-favorites-chip');

  return h(
    Page,
    // <ion-content fullscreen="true"> (schedule.html)
    { fullscreen: true },
    h(Header, null, toolbar),
    h(
      View,
      { style: { flex: 1 } },
      h(
        Content,
        { fullscreen: true },
        // .filter-chips: flex, gap 8px, padding 16px 16px 8px
        h(
          View,
          { style: { flexDirection: 'row', gap: 8, paddingTop: 16, paddingHorizontal: 16, paddingBottom: 8 } },
          h(FilterChip, { selected: favChipSelected, text: 'Favorites', label: 'Favorites', pressed: favoritesOnly, onPress: () => setFavoritesOnly((v) => !v) }),
          h(FilterChip, {
            selected: excludeTrackNames.length > 0,
            text: excludeTrackNames.length ? trackSummary : 'Tracks',
            label: excludeTrackNames.length ? trackSummary : 'Tracks',
            caret: true,
            onPress: presentFilter,
          }),
        ),
        shownSessions > 0
          ? h(
              List,
              null,
              day.groups
                .filter((group) => !group.hide)
                .map((group, gi) =>
                  h(
                    View,
                    { key: `${gi}-${group.time}` },
                    h(ItemDivider, null, group.time),
                    group.sessions
                      .filter((s) => !s.hide)
                      .map((session) =>
                        h(SlidingSession, { key: session.id, session, favoritesOnly, overlays, onPress: () => navigateByUrl(`/app/tabs/schedule/session/${session.id}`) }),
                      ),
                  ),
                ),
            )
          : h(ListHeader, null, 'No Sessions Found'),
      ),
      h(ShareFab),
    ),
  );
}
