// pages/map/map.ts (inline template), map.scss. The original draws a Leaflet map with OpenStreetMap tiles and unpkg
// marker images, all from the network; the map is not a registered screen. The port keeps the page (its header and
// title) and the locations of data.json (LocationService.loadLocations), listed where the map canvas is, without any
// network request.
import React from 'react';
import { View } from 'react-native';
import { useMenu } from '../AppMenu';
import { getMap } from '../services/conference';
import { useTheme } from '../theme';
import { T, h } from '../ui/core';
import { Item, List } from '../ui/list';
import { Content, Page } from '../ui/page';
import { Header, MenuButtonView, Title, Toolbar } from '../ui/toolbar';

export default function MapPage() {
  const theme = useTheme();
  const menu = useMenu();
  const locations = getMap().map((location, index) => ({ ...location, id: index + 1 }));
  return h(
    Page,
    null,
    h(Header, null, h(Toolbar, { start: h(MenuButtonView, { onPress: menu.open }) }, h(Title, null, 'Map'))),
    h(
      Content,
      null,
      h(
        List,
        null,
        locations.map((l) =>
          h(Item, {
            key: l.id,
            children: h(
              View,
              { style: { flex: 1, marginVertical: 10 } },
              h(T, { size: 16, color: theme.text }, l.name),
              h(T, { size: 14, lineHeight: 20, color: theme.labelP }, `${l.lat}, ${l.lng}`),
            ),
          }),
        ),
      ),
    ),
  );
}
