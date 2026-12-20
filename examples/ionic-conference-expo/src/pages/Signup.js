// pages/signup/signup.html, signup.scss, signup.ts
import React from 'react';
import { View } from 'react-native';
import { useMenu } from '../AppMenu';
import { navigateByUrl } from '../nav';
import { defect } from '../rwaDefect';
import { signup } from '../services/user';
import { h } from '../ui/core';
import { LogoBlock } from '../ui/AppIcon';
import { BlockButton, StackedInput } from '../ui/forms';
import { Content, Page } from '../ui/page';
import { Header, MenuButtonView, Title, Toolbar } from '../ui/toolbar';

export default function SignupPage() {
  const menu = useMenu();
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [submitted, setSubmitted] = React.useState(false);

  const onSignup = () => {
    setSubmitted(true);
    if (username && password) {
      signup(username);
      navigateByUrl('/app/tabs/schedule');
    }
  };

  return h(
    Page,
    null,
    h(Header, null, h(Toolbar, { start: h(MenuButtonView, { onPress: menu.open }) }, h(Title, null, 'Signup'))),
    h(
      Content,
      null,
      h(LogoBlock),
      h(
        View,
        { style: { padding: 16 } },
        h(StackedInput, { label: 'Username', value: username, onChangeText: setUsername, errorText: 'Username is required', touched: submitted, style: { marginBottom: 10 } }),
        h(StackedInput, { label: 'Password', value: password, onChangeText: setPassword, secure: true, errorText: 'Password is required', touched: submitted, style: { marginBottom: 10 } }),
        // one ion-col with an expand="block" button; d18-signup-button: not full width (an inline button, expand unset)
        h(
          View,
          { style: { flexDirection: 'row', flexWrap: 'wrap' } },
          h(
            View,
            { style: { flex: 1, padding: 5, alignItems: defect('d18-signup-button') ? 'flex-start' : 'stretch' } },
            h(BlockButton, { text: 'Create', onPress: onSignup }),
          ),
        ),
      ),
    ),
  );
}
