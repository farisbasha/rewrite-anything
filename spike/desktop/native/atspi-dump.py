#!/usr/bin/env python3
# Spike only: prints the AT-SPI tree of every application on the desktop (roles and names, depth 6).
import gi
gi.require_version('Atspi', '2.0')
from gi.repository import Atspi

def walk(a, d, out):
    if d > 12 or a is None:
        return
    try:
        out.append('  ' * d + f'{a.get_role_name()} "{(a.get_name() or "")[:60]}"')
        for i in range(min(a.get_child_count(), 60)):
            walk(a.get_child_at_index(i), d + 1, out)
    except Exception as e:
        out.append('  ' * d + f'! {e}')

desk = Atspi.get_desktop(0)
out = [f'apps: {desk.get_child_count()}']
for i in range(desk.get_child_count()):
    walk(desk.get_child_at_index(i), 0, out)
print('\n'.join(out))
