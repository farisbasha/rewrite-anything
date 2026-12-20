// pages/speaker-list/speaker-list.html, speaker-list.scss, speaker-list.ts
import React from 'react';
import { Image, View } from 'react-native';
import { useMenu } from '../AppMenu';
import { navigateByUrl } from '../nav';
import { defect } from '../rwaDefect';
import { getSpeakers } from '../services/conference';
import { useTheme } from '../theme';
import { SHADOW, T, h, cssBorder } from '../ui/core';
import { Item } from '../ui/list';
import { Content, Page } from '../ui/page';
import { Header, MenuButtonView, Title, Toolbar } from '../ui/toolbar';
import { speakerImage } from './speakerImages';

/** ion-card.speaker-card md: margin 10px (no bottom margin but on the last column), radius 4px, the card shadow,
 * --ion-card-background, 0.875rem (card.md.css, speaker-list.scss). */
function SpeakerCard({ speaker, last, index }) {
  const theme = useTheme();
  const open = (url) => navigateByUrl(url);
  return h(
    View,
    {
      style: {
        marginTop: 10,
        marginHorizontal: 10,
        marginBottom: last ? 10 : 0,
        borderRadius: 4,
        backgroundColor: theme.cardBackground,
        boxShadow: SHADOW.button,
      },
    },
    h(
      View,
      { style: { borderRadius: 4, overflow: 'hidden' } },
      // ion-card-header (padding 0): the speaker item, --min-height 85px, lines none, detail false
      h(Item, {
        lines: 'none',
        minHeight: 85,
        background: theme.itemBackground,
        onPress: () => open(`/app/tabs/speakers/speaker-details/${speaker.id}`),
        accessibilityRole: 'link',
        // ion-avatar slot="start" in an item: 40px (item.md.css ::slotted(ion-avatar)), round, margin 8px 16px 8px 0
        start: h(Image, {
          source: speakerImage(speaker.profilePic),
          accessibilityLabel: `${speaker.name} profile picture`,
          accessible: true,
          style: { width: 40, height: 40, borderRadius: 20, marginVertical: 8, marginRight: 16 },
        }),
        children: h(
          View,
          { style: { flex: 1, marginVertical: 10 } },
          // h2: label margins 2px 0; speaker-list.scss 18px, weight 500, letter-spacing 0.02em; line-height 1.2
          // (typography.css, the label sets none for h2)
          h(T, { size: 18, lineHeight: 21.6, weight: 500, color: theme.text, style: { marginVertical: 2, letterSpacing: 0.36 } }, speaker.name),
          // p: 13px, letter-spacing 0.02em (speaker-list.scss), line-height 1.25rem, margin 0 0 2px, label p colour
          // d10-speaker-title: the first speaker's title not shown
          defect('d10-speaker-title') && index === 0
            ? null
            : h(T, { size: 13, lineHeight: 20, color: theme.labelP, style: { marginBottom: 2, letterSpacing: 0.26 } }, speaker.title),
        ),
      }),
      // ion-card-content (padding 0) > ion-list lines="none": padding 0, a 1px top border in
      // --ion-background-color-step-150 (speaker-list.scss .md ion-list)
      h(
        View,
        { style: { borderTopWidth: cssBorder(1), borderTopColor: theme.rule, backgroundColor: theme.itemBackground } },
        [...(speaker.sessions ?? []).map((s) => ({ key: s.id, text: s.name, url: `/app/tabs/speakers/session/${s.id}` })), { key: 'about', text: `About ${speaker.name}`, url: `/app/tabs/speakers/speaker-details/${speaker.id}` }].map((row) =>
          h(Item, {
            key: row.key,
            lines: 'none',
            onPress: () => open(row.url),
            accessibilityRole: 'link',
            accessibilityLabel: row.text,
            hideChildren: true,
            // h3 in a label: margin 2px 0, 0.875rem, line-height normal
            children: h(View, { style: { flex: 1, marginVertical: 10 } }, h(T, { size: 14, color: theme.text, style: { marginVertical: 2 } }, row.text)),
          }),
        ),
      ),
    ),
  );
}

export default function SpeakerListPage() {
  const menu = useMenu();
  const speakers = getSpeakers();
  return h(
    Page,
    // <ion-content fullscreen="true"> (speaker-list.html)
    { fullscreen: true },
    h(Header, null, h(Toolbar, { start: h(MenuButtonView, { onPress: menu.open }) }, h(Title, null, 'Speakers'))),
    h(
      Content,
      // ion-grid fixed: padding 5px (grid.css, width 100% below 576px); each ion-col size="12": padding 5px, full width
      { contentStyle: { padding: 5 }, fullscreen: true },
      speakers.map((speaker, i) =>
        h(View, { key: speaker.id, style: { padding: 5 } }, h(SpeakerCard, { speaker, index: i, last: i === speakers.length - 1 })),
      ),
    ),
  );
}
