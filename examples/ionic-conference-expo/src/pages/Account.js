// pages/account/account.html, account.scss, account.ts (route guarded by providers/check-logged-in.guard.ts in nav.js)
import React from 'react';
import { Image, TouchableWithoutFeedback, View } from 'react-native';
import { useMenu } from '../AppMenu';
import { navigateByUrl } from '../nav';
import { defect } from '../rwaDefect';
import { getUsername, logout, setUsername } from '../services/user';
import { useTheme } from '../theme';
import { T, h } from '../ui/core';
import { Item, List } from '../ui/list';
import { useOverlays } from '../ui/overlays';
import { Content, Page } from '../ui/page';
import { Header, MenuButtonView, Title, Toolbar } from '../ui/toolbar';

// the generic silhouette, the same network request as the original (ngSrc, width and height 140)
const AVATAR = 'https://www.gravatar.com/avatar?d=mm&s=140';

// a (click) handler on a plain ion-item: the item stays a div (no ripple, no button role)
const ClickArea = ({ onPress, children }) => h(TouchableWithoutFeedback, { onPress, accessible: false }, h(View, null, children));

export default function AccountPage() {
  const theme = useTheme();
  const menu = useMenu();
  const overlays = useOverlays();
  const [username, setName] = React.useState('');

  const refresh = () => getUsername().then((u) => setName(u ?? ''));
  React.useEffect(() => {
    refresh();
  }, []);

  const changeUsername = () =>
    overlays.present('alert', {
      header: 'Change Username',
      buttons: [
        'Cancel',
        {
          text: 'Ok',
          // wait for the write before reading it back
          handler: (data) => {
            setUsername(data.username).then(refresh);
          },
        },
      ],
      inputs: [{ type: 'text', name: 'username', value: username, placeholder: 'username' }],
    });

  const rows = [
    ['Update Picture', () => console.log('Clicked to update picture')],
    ['Change Username', changeUsername],
    ['Change Password', () => console.log('Clicked to change password')],
    ['Support', () => navigateByUrl('/support')],
    [
      'Logout',
      () => {
        logout();
        navigateByUrl('/login');
      },
    ],
  ];

  return h(
    Page,
    null,
    h(Header, null, h(Toolbar, { start: h(MenuButtonView, { onPress: menu.open }) }, h(Title, null, 'Account'))),
    h(
      Content,
      null,
      username
        ? h(
            // .ion-padding-top .ion-text-center: padding-top 16px, centred
            View,
            { style: { paddingTop: 16, alignItems: 'center' } },
            // img 140 x 140, round (account.scss); it sits on the baseline of a 1rem line (strut descent 4px), so the
            // line is 144px high
            h(
              View,
              { style: { height: 144 } },
              h(Image, { source: { uri: AVATAR }, accessible: true, accessibilityLabel: 'User avatar', style: { width: 140, height: 140, borderRadius: 70 } }),
            ),
            // h2: margin 18px 0 10px, 1.5rem, weight 500, line-height 1.2; d16-account-bold: bold. Its 10px bottom margin collapses
            // with the inset list's 16px top margin (CSS 2.2 8.3.1, adjoining block margins): the gap is 16px, the list's
            h(T, { size: 24, lineHeight: 28.8, weight: defect('d16-account-bold') ? 700 : 500, color: theme.text, accessibilityRole: 'header', style: { marginTop: 18, marginBottom: 0, alignSelf: 'stretch', textAlign: 'center' } }, username),
            // ion-list inset: margin 16px, radius 2px; the items (text-align: initial) are not buttons (no button attribute)
            h(
              List,
              { inset: true, style: { alignSelf: 'stretch' } },
              rows.map(([text, onPress], i) =>
                h(
                  ClickArea,
                  { key: text, onPress },
                  h(Item, {
                    last: i === rows.length - 1,
                    // the clickable ion-item's text fills the item's inner box (.input-wrapper, flex 1) and Chrome
                    // reports that box under the item's name
                    children: h(
                      View,
                      { accessible: true, accessibilityLabel: text, style: { flex: 1, alignSelf: 'stretch', justifyContent: 'center' } },
                      h(T, { size: 16, color: theme.text }, text),
                    ),
                  }),
                ),
              ),
            ),
          )
        : null,
    ),
  );
}
