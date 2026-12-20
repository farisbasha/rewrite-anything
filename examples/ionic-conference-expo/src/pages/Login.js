// pages/login/login.html, login.scss, login.ts
import React from 'react';
import { View } from 'react-native';
import { useMenu } from '../AppMenu';
import { navigateByUrl } from '../nav';
import { defect } from '../rwaDefect';
import { login } from '../services/user';
import { h } from '../ui/core';
import { LogoBlock } from '../ui/AppIcon';
import { BlockButton, StackedInput } from '../ui/forms';
import { Content, Page } from '../ui/page';
import { Header, MenuButtonView, Title, Toolbar } from '../ui/toolbar';

export default function LoginPage() {
  const menu = useMenu();
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [submitted, setSubmitted] = React.useState(false);

  const onLogin = () => {
    setSubmitted(true);
    if (username && password) {
      login(username);
      navigateByUrl('/app/tabs/schedule');
    }
    // otherwise markAllAsTouched: the required messages of the empty fields show
  };

  return h(
    Page,
    null,
    h(Header, null, h(Toolbar, { start: h(MenuButtonView, { onPress: menu.open }) }, h(Title, null, 'Login'))),
    h(
      Content,
      null,
      h(LogoBlock),
      // .login-form: padding 16px; ion-input margin-bottom 10px
      h(
        View,
        { style: { padding: 16 } },
        h(StackedInput, { label: 'Username', value: username, onChangeText: setUsername, errorText: 'Username is required', touched: submitted, autoCapitalize: 'none', autoCorrect: false, style: { marginBottom: 10 } }),
        h(StackedInput, { label: 'Password', value: password, onChangeText: setPassword, secure: true, errorText: 'Password is required', touched: submitted, style: { marginBottom: 10 } }),
        // ion-row (flex, wrap) > two ion-col (flex 1, padding 5px)
        h(
          View,
          { style: { flexDirection: 'row', flexWrap: 'wrap' } },
          h(View, { style: { flex: 1, padding: 5 } }, h(BlockButton, { text: 'Login', onPress: onLogin })),
          // color="light"; d14-signup-colour: the primary colour instead
          h(View, { style: { flex: 1, padding: 5 } }, h(BlockButton, { text: 'Signup', color: defect('d14-signup-colour') ? 'primary' : 'light', onPress: () => navigateByUrl('/signup') })),
        ),
      ),
    ),
  );
}

