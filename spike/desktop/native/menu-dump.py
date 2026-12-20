#!/usr/bin/env python3
# Spike only: reads the dbusmenu of every registered tray item (file from sni-watcher.py) and prints it as JSON.
# With argv[2] = a label, clicks the first item with that label instead.
import json
import sys
import dbus

bus = dbus.SessionBus()
lines = [l.split() for l in open(sys.argv[1]) if l.strip()]
out = []


def node(t):
    ident, props, children = t
    p = {str(k): (str(v) if not isinstance(v, (dbus.Boolean, dbus.Int32)) else int(v)) for k, v in props.items() if k != 'icon-data'}
    return {'id': int(ident), **p, 'children': [node(c) for c in children]}


def find(n, label):
    if n.get('label') == label:
        return n
    for c in n['children']:
        r = find(c, label)
        if r:
            return r
    return None


for name, path in lines:
    item = bus.get_object(name, path)
    props = dbus.Interface(item, dbus.PROPERTIES_IFACE)
    allp = props.GetAll('org.kde.StatusNotifierItem')
    menu_path = str(allp.get('Menu', ''))
    entry = {'service': name, 'path': path, 'title': str(allp.get('Title', '')), 'tooltip': str(allp.get('ToolTip', ''))[:200], 'menuPath': menu_path}
    if menu_path:
        menu = dbus.Interface(bus.get_object(name, menu_path), 'com.canonical.dbusmenu')
        rev, layout = menu.GetLayout(0, -1, dbus.Array([], signature='s'))
        tree = node(layout)
        if len(sys.argv) > 2:
            hit = find(tree, sys.argv[2])
            if hit:
                menu.Event(hit['id'], 'clicked', dbus.Int32(0, variant_level=1), dbus.UInt32(0))
                entry['clicked'] = hit['id']
        entry['menu'] = tree
    out.append(entry)
print(json.dumps(out, indent=2))
