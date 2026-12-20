// pages/schedule-filter/schedule-filter.html, schedule-filter.scss, schedule-filter.ts (md branch), shown in a full-screen
// md modal (modal.md.css) by SchedulePage.presentFilter.
import React from 'react';
import { ScrollView } from 'react-native';
import { defect } from '../rwaDefect';
import { getTracks } from '../services/conference';
import { useTheme } from '../theme';
import { h } from '../ui/core';
import { CheckboxRow, ToggleRow } from '../ui/forms';
import { Item, List, ListHeader } from '../ui/list';
import { Page } from '../ui/page';
import { Footer, Header, Title, Toolbar, ToolbarTextButton } from '../ui/toolbar';

export default function ScheduleFilterPage({ excludedTracks = [], favoritesOnly = false, dismiss }) {
  const theme = useTheme();
  // ionViewWillEnter; d05-favorites-toggle: the toggle on
  const [showFavoritesOnly, setShowFavoritesOnly] = React.useState(favoritesOnly || defect('d05-favorites-toggle'));
  const [tracks, setTracks] = React.useState(() => {
    const filterTracks = getTracks().map((track) => ({
      name: track.name,
      icon: track.icon,
      // d04-food-unchecked: Food unchecked
      isChecked: excludedTracks.indexOf(track.name) === -1 && !(defect('d04-food-unchecked') && track.name === 'Food'),
    }));
    // Sort tracks alphabetically by name
    filterTracks.sort((a, b) => a.name.localeCompare(b.name));
    return filterTracks;
  });

  const selectAll = (check) => setTracks((ts) => ts.map((t) => ({ ...t, isChecked: check })));
  const reset = () => {
    setShowFavoritesOnly(false);
    selectAll(false);
  };
  const applyFilters = () => {
    const excluded = tracks.filter((c) => !c.isChecked).map((c) => c.name);
    dismiss({ excludedTracks: excluded, favoritesOnly: showFavoritesOnly });
  };

  // schedule-filter.scss .md ion-checkbox: transparent box and borders, the checkmark in the primary colour
  const checkboxVars = { backgroundChecked: 'transparent', borderColor: 'transparent', borderColorChecked: 'transparent', checkmark: theme.primary };

  return h(
    Page,
    null,
    h(
      Header,
      null,
      h(
        Toolbar,
        {
          start: h(ToolbarTextButton, { text: 'Reset', capitalize: true, onPress: reset }),
          end: h(ToolbarTextButton, { text: 'Done', capitalize: true, strong: true, onPress: applyFilters }),
        },
        h(Title, null, 'Filter Sessions'),
      ),
    ),
    h(
      ScrollView,
      { style: { flex: 1, backgroundColor: theme.background } },
      // lines="full"; .md ion-list { background: inherit }: the content's background shows in the list's padding
      h(
        List,
        { lines: 'full', background: 'transparent' },
        h(Item, { children: h(ToggleRow, { label: 'Favorites only', checked: showFavoritesOnly, onChange: setShowFavoritesOnly }) }),
      ),
      h(
        List,
        { lines: 'full', background: 'transparent' },
        h(ListHeader, null, 'Tracks'),
        tracks.map((track) =>
          h(Item, {
            key: track.name,
            children: h(CheckboxRow, {
              label: track.name,
              checked: track.isChecked,
              vars: checkboxVars,
              onChange: (v) => setTracks((ts) => ts.map((t) => (t.name === track.name ? { ...t, isChecked: v } : t))),
            }),
          }),
        ),
      ),
    ),
    h(
      Footer,
      null,
      h(Toolbar, {
        start: h(ToolbarTextButton, { text: 'Deselect All', capitalize: true, onPress: () => selectAll(false) }),
        end: h(ToolbarTextButton, { text: 'Select All', capitalize: true, onPress: () => selectAll(true) }),
      }),
    ),
  );
}
