// pages/session-detail/session-detail.html, session-detail.scss, session-detail.ts. Opened in the schedule tab
// (/app/tabs/schedule/session/:id) and in the speakers tab (/app/tabs/speakers/session/:id).
import React from 'react';
import { View } from 'react-native';
import { backOr } from '../nav';
import { defect } from '../rwaDefect';
import { findSession } from '../services/conference';
import { addFavorite, hasFavorite, removeFavorite } from '../services/user';
import { trackColor, useTheme } from '../theme';
import { Icon, T, h } from '../ui/core';
import { Item, List } from '../ui/list';
import { useOverlays } from '../ui/overlays';
import { Content, Page } from '../ui/page';
import { BackButton, Header, Toolbar, ToolbarIconButton } from '../ui/toolbar';

const ACTIONS = [
  ['watch', 'Watch'],
  ['add to calendar', 'Add to Calendar'],
  ['mark as unwatched', 'Mark as Unwatched'],
  ['download video', 'Download Video'],
  ['leave feedback', 'Leave Feedback'],
];

export default function SessionDetailPage({ navigation, route }) {
  const theme = useTheme();
  const overlays = useOverlays();
  const session = findSession(route.params?.sessionId);
  const [isFavorite, setIsFavorite] = React.useState(() => (session ? hasFavorite(session.name) : false));
  // Names the favorite button by what tapping it does
  const favoriteLabel = isFavorite ? 'Remove favorite' : 'Add favorite';

  const toggleFavorite = () => {
    if (!session) return;
    if (hasFavorite(session.name)) {
      removeFavorite(session.name);
      setIsFavorite(false);
    } else {
      addFavorite(session.name);
      setIsFavorite(true);
    }
  };

  const shareSession = () => {
    if (!session) return;
    overlays.present('actionSheet', {
      header: `Share ${session.name}`,
      buttons: [{ text: 'Copy Link' }, { text: 'Share via ...' }, { text: 'Cancel', role: 'cancel' }],
    });
  };

  const sessionClick = (item) => console.log('Clicked', item);

  return h(
    Page,
    null,
    h(
      Header,
      null,
      h(Toolbar, {
        // defaultHref '/app/tabs/schedule' (set in ionViewDidEnter)
        start: h(BackButton, { onPress: () => backOr(navigation, '/app/tabs/schedule') }),
        end: [
          h(ToolbarIconButton, { key: 'f', icon: isFavorite ? 'star' : 'star-outline', label: favoriteLabel, onPress: toggleFavorite }),
          h(ToolbarIconButton, { key: 's', icon: 'share', label: 'Share', onPress: shareSession }),
        ],
      }),
    ),
    h(
      Content,
      null,
      session
        ? h(
            View,
            // .ion-padding: 16px
            { style: { padding: 16 } },
            // h1: margin 0 (session-detail.scss), 1.625rem, weight 500, line-height 1.2 (typography.css)
            h(T, { size: 26, lineHeight: 31.2, weight: 500, color: theme.text, accessibilityRole: 'header' }, session.name),
            // the track spans, inline after the h1: 1rem, line-height normal, `.session-track-<track>` colour. Inline text
            // in a generic block is a static-text node in Chrome with the box of its glyphs, not of the line (the h1 and
            // p are nodes of their own with the block's box), so this line is as wide as its text
            h(
              T,
              { size: 16, color: theme.text, style: { alignSelf: 'flex-start' } },
              session.tracks.map((track, i) =>
                h(
                  T,
                  {
                    key: i,
                    size: 16,
                    // d09-session-track-colour: the medium grey instead of the track colour
                    color: defect('d09-session-track-colour') ? theme.medium : trackColor(theme, track),
                  },
                  (i ? ' ' : '') + track,
                ),
              ),
            ),
            // p: the browser's 1em margins, 1rem, the content colour
            h(T, { size: 16, color: theme.text, style: { marginVertical: 16 } }, session.description),
            // ion-text color="medium": "start – end", a <br>, the location
            h(T, { size: 16, color: theme.medium, style: { alignSelf: 'flex-start' } }, `${session.timeStart} \u2013 ${session.timeEnd}`),
            defect('d08-session-location') ? null : h(T, { size: 16, color: theme.medium, style: { alignSelf: 'flex-start' } }, session.location),
          )
        : null,
      h(
        List,
        null,
        ACTIONS.map(([key, text]) =>
          h(Item, {
            key,
            onPress: () => sessionClick(key),
            accessibilityRole: 'button',
            accessibilityLabel: text,
            hideChildren: true,
            rippleColor: theme.primaryRgba(0.16),
            // ion-label color="primary"
            children: h(View, { style: { flex: 1, marginVertical: 10 } }, h(T, { size: 16, color: theme.primary }, text)),
            end:
              key === 'download video'
                ? // ion-icon slot="end" size="small": 18px (icon.css .icon-small), margin 12px 0 12px 16px (item.md.css)
                  h(Icon, { name: 'cloud-download', size: 18, color: theme.primary, style: { marginVertical: 12, marginLeft: 16 } })
                : null,
          }),
        ),
      ),
    ),
  );
}
