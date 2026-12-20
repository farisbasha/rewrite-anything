// pages/support/support.html, support.scss, support.ts and providers/can-deactivate-support.guard.ts
import { useFocusEffect } from '@react-navigation/native';
import React from 'react';
import { View } from 'react-native';
import { useMenu } from '../AppMenu';
import { setDeactivateGuard } from '../nav';
import { defect } from '../rwaDefect';
import { h } from '../ui/core';
import { LogoBlock } from '../ui/AppIcon';
import { BlockButton, StackedTextarea } from '../ui/forms';
import { useOverlays } from '../ui/overlays';
import { Content, Page } from '../ui/page';
import { Header, MenuButtonView, Title, Toolbar } from '../ui/toolbar';

export default function SupportPage({ navigation }) {
  const menu = useMenu();
  const overlays = useOverlays();
  const [supportMessage, setSupportMessage] = React.useState('');
  const [submitted, setSubmitted] = React.useState(false);
  const [formKey, setFormKey] = React.useState(0);
  const messageRef = React.useRef('');
  messageRef.current = supportMessage;

  // ionViewDidEnter
  React.useEffect(() => {
    const t = setTimeout(() => overlays.present('toast', { message: 'This does not actually send a support request.', duration: 3000 }), 0);
    return () => clearTimeout(t);
  }, []);

  // canDeactivateSupportPage: an unsent message asks before leaving
  const canDeactivate = React.useCallback(async () => {
    if (!messageRef.current || messageRef.current.trim().length === 0) return true;
    const alert = overlays.present('alert', {
      header: 'Leave this page?',
      message: 'Are you sure you want to leave this page? Your support message will not be submitted.',
      buttons: [
        { text: 'Stay', role: 'cancel', handler: () => false },
        { text: 'Leave', handler: () => true },
      ],
    });
    const { role } = await alert.onDidDismiss;
    const leave = role !== 'cancel';
    // the page is about to go: its own beforeRemove check must not ask a second time
    if (leave) messageRef.current = '';
    return leave;
  }, [overlays]);

  useFocusEffect(
    React.useCallback(() => {
      setDeactivateGuard(canDeactivate);
      return () => setDeactivateGuard(null);
    }, [canDeactivate]),
  );
  // hardware back leaves through the same guard
  React.useEffect(
    () =>
      navigation.addListener('beforeRemove', (e) => {
        if (!messageRef.current || messageRef.current.trim().length === 0) return;
        e.preventDefault();
        setDeactivateGuard(null);
        canDeactivate().then((leave) => {
          if (leave) {
            messageRef.current = '';
            navigation.dispatch(e.data.action);
          } else {
            setDeactivateGuard(canDeactivate);
          }
        });
      }),
    [navigation, canDeactivate],
  );

  const submit = async () => {
    setSubmitted(true);
    if (supportMessage) {
      // Clear the message and its touched state, so the empty field doesn't show its required message
      setSupportMessage('');
      setSubmitted(false);
      setFormKey((k) => k + 1);
      // Replace the notice if it's still open, so the two toasts don't overlap
      if (overlays.topToast()) overlays.dismissToasts();
      overlays.present('toast', { message: 'Your support request has been sent.', duration: 3000 });
    }
  };

  return h(
    Page,
    null,
    h(Header, null, h(Toolbar, { start: h(MenuButtonView, { onPress: menu.open }) }, h(Title, null, 'Support'))),
    h(
      Content,
      null,
      h(LogoBlock),
      h(
        View,
        { style: { padding: 16 } },
        h(StackedTextarea, {
          key: formKey,
          label: 'Enter your support message below',
          value: supportMessage,
          onChangeText: setSupportMessage,
          // rows="6"; d15-support-rows: 5
          rows: defect('d15-support-rows') ? 5 : 6,
          errorText: 'Support message is required',
          touched: submitted,
        }),
        h(View, { style: { flexDirection: 'row', flexWrap: 'wrap' } }, h(View, { style: { flex: 1, padding: 5 } }, h(BlockButton, { text: 'Submit', onPress: submit }))),
      ),
    ),
  );
}
