// pages/speaker-detail/speaker-detail.html, speaker-detail.scss, speaker-detail.ts
import React from 'react';
import { Image, ImageBackground, Linking, View } from 'react-native';
import { backOr } from '../nav';
import { defect } from '../rwaDefect';
import { findSpeaker } from '../services/conference';
import { useTheme } from '../theme';
import { SHADOW, T, h } from '../ui/core';
import { Chip } from '../ui/forms';
import { useOverlays } from '../ui/overlays';
import { Content, Page } from '../ui/page';
import { BackButton, Header, Toolbar, ToolbarIconButton } from '../ui/toolbar';
import { speakerImage } from './speakerImages';

const BACKGROUND = require('../assets/img/speaker-background.png');

export default function SpeakerDetailPage({ navigation, route }) {
  const theme = useTheme();
  const overlays = useOverlays();
  const speaker = findSpeaker(route.params?.speakerId);

  const openExternalUrl = (url) => Linking.openURL(url).catch(() => {});

  const openSpeakerShare = () =>
    overlays.present('actionSheet', {
      header: `Share ${speaker.name}`,
      buttons: [{ text: 'Copy Link' }, { text: 'Share via ...' }, { text: 'Cancel', role: 'cancel' }],
    });

  // mode is fixed to 'ios' in the original's openContact, so no icons
  const openContact = () =>
    overlays.present('actionSheet', {
      header: `Contact ${speaker.name}`,
      buttons: [
        { text: `Email ( ${speaker.email} )`, handler: () => Linking.openURL(`mailto:${speaker.email}`).catch(() => {}) },
        { text: `Call ( ${speaker.phone} )`, handler: () => Linking.openURL(`tel:${speaker.phone}`).catch(() => {}) },
        { text: 'Cancel', role: 'cancel' },
      ],
    });

  // .speaker-background img: width 70px, height auto (the JPEGs are square), round; d11-speaker-avatar: 60px
  const photo = defect('d11-speaker-avatar') ? 60 : 70;

  return h(
    Page,
    null,
    h(
      Content,
      null,
      // .speaker-background: 250px high (+ the top safe area, 0 here), flex column centred, the background PNG
      // `center / cover`, the md shadow
      h(
        View,
        { style: { height: 250, boxShadow: SHADOW.button, zIndex: 1 } },
        h(
          ImageBackground,
          { source: BACKGROUND, resizeMode: 'cover', style: { flex: 1, alignItems: 'center', justifyContent: 'center' } },
          h(Image, {
            source: speaker ? speakerImage(speaker.profilePic) : undefined,
            accessible: true,
            accessibilityLabel: speaker?.name ?? 'Speaker profile',
            // Chrome draws a downscaled image from a mip level, not from the full decode: the largest level not smaller
            // than the drawn size (cc MipMapUtil::GetLevelForSize, software_image_decode_cache_utils.cc; 512px drawn at
            // 184 device px comes from the 256px level), then filters that linearly. Fresco's `resize` decodes the JPEG
            // smaller before the draw, closer to that than scaling the full 512px decode (`scale`). (Iteration 2: a
            // 198 px² cluster in the photo.)
            resizeMethod: 'resize',
            style: { width: photo, height: photo, borderRadius: photo / 2 },
          }),
          // h2: position absolute, bottom 10px, white; margin-bottom 10px, 1.5rem, weight 500, line-height 1.2
          h(
            View,
            { style: { position: 'absolute', left: 0, right: 0, bottom: 20, alignItems: 'center' } },
            h(T, { size: 24, lineHeight: 28.8, weight: 500, color: '#ffffff', accessibilityRole: 'header' }, speaker?.name ?? 'Loading...'),
          ),
        ),
      ),
      // .ion-padding.speaker-detail: padding 16px; p margin 16px 6px, 1rem; hr margin 20px 0, 1px,
      // --ion-background-color-step-150
      h(
        View,
        { style: { padding: 16 } },
        // the p's 16px bottom margin collapses with the hr's 20px top margin (CSS 2.2 8.3.1): 20px between them
        h(T, { size: 16, color: theme.text, style: { marginTop: 16, marginBottom: 0, marginHorizontal: 6 } }, `${speaker?.about ?? 'Loading biography...'} Say hello on social media!`),
        h(View, { style: { height: 1, marginVertical: 20, backgroundColor: theme.rule } }),
        speaker
          ? h(
              View,
              { style: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' } },
              h(Chip, { icon: 'logo-twitter', text: 'Twitter', base: theme.twitter, shade: '#1a8ed7', label: 'Visit Twitter profile', onPress: () => openExternalUrl(`https://twitter.com/${speaker.twitter}`) }),
              // no space between the inline-flex chips: the Angular compiler drops whitespace-only text nodes between
              // elements (preserveWhitespaces defaults to false; the app does not set it)
              h(Chip, { icon: 'logo-github', text: 'GitHub', base: theme.darkColor, shade: theme.dark ? '#d7d8da' : '#1e2023', label: 'Visit GitHub profile', onPress: () => openExternalUrl('https://github.com/ionic-team/ionic-framework') }),
              h(Chip, { icon: 'logo-instagram', text: 'Instagram', base: theme.instagram, shade: '#8330a5', label: 'Visit Instagram profile', onPress: () => openExternalUrl(`https://instagram.com/${speaker.instagram}`) }),
            )
          : null,
      ),
    ),
    // ion-header inside the content with its toolbar `position: absolute` at the top: transparent, white buttons
    h(
      Header,
      { noBorder: true, overlay: true },
      h(Toolbar, {
        transparent: true,
        color: '#ffffff',
        start: h(BackButton, { onPress: () => backOr(navigation, '/app/tabs/speakers') }),
        end: speaker
          ? [
              // [md]="'call-sharp'", [md]="'share-sharp'"
              h(ToolbarIconButton, { key: 'c', icon: 'call-sharp', label: 'Contact', onPress: openContact }),
              h(ToolbarIconButton, { key: 's', icon: 'share-sharp', label: 'Share', onPress: openSpeakerShare }),
            ]
          : null,
      }),
    ),
  );
}
