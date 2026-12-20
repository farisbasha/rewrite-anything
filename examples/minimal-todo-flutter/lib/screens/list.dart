// MainActivity + MainFragment (fragment_main.xml, list_circle_try.xml, menu_main.xml).
import 'package:flutter/material.dart';

import '../dates.dart';
import '../defects.dart';
import '../linear.dart';
import '../main.dart';
import '../palette.dart';
import '../platform.dart';
import '../px.dart';
import '../shadow.dart';
import '../store.dart';
import '../view_text.dart';
import '../widgets.dart';
import 'about.dart';
import 'edit.dart';
import 'settings.dart';

class ListScreen extends StatefulWidget {
  const ListScreen({super.key, this.openMenu = false});

  /// The route hook's `menu`: Toolbar.showOverflowMenu() 300 ms after the list starts.
  final bool openMenu;

  @override
  State<ListScreen> createState() => _ListScreenState();
}

class _ListScreenState extends State<ListScreen> {
  bool _is24 = false;

  @override
  void initState() {
    super.initState();
    // the list's window pans (no editable field): the system's choice for an activity without windowSoftInputMode
    Platform.softInput(false);
    Platform.is24Hour().then((v) => mounted ? setState(() => _is24 = v) : null);
    if (widget.openMenu) {
      Future<void>.delayed(const Duration(milliseconds: 300), () {
        if (mounted) _menu();
      });
    }
  }

  /// The overflow menu is a popup over the list: the list, its FAB and the FAB's shadow stay on screen under it.
  bool _menuOpen = false;

  Future<void> _menu() async {
    setState(() => _menuOpen = true);
    await Navigator.of(context).push(OverflowMenuRoute(StoreScope.of(context).dark));
    if (mounted) setState(() => _menuOpen = false);
  }

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final p = Palette(store.dark);
    final items = store.items;
    final fabMargin = Defect.on('d4-fab-margin') ? dp(24) : dp(16);
    return ColoredBox(
      // RecyclerView background: primary_lightest in light mode (MainFragment); dark: the AppBarLayout's colorPrimary shows through
      color: p.dark ? Palette.primary : Palette.primaryLightest,
      child: Stack(
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // the toolbar's title is made in onCreate under the manifest's dark theme; the menu after the fragment's setTheme, so the
              // overflow icon follows the app's setting
              AppToolbar(
                title: 'Minimal',
                titleColor: Palette.manifest.textPrimary,
                overflow: p.dark ? 'abc_ic_menu_moreoverflow_mtrl_alpha' : 'ic_menu_overflow_light',
                overflowTint: p.dark ? p.textSecondary : null,
                onOverflow: _menu,
              ),
              Expanded(
                child: ListView.builder(
                  padding: EdgeInsets.zero,
                  itemCount: items.length,
                  itemBuilder: (context, i) {
                    var item = items[i];
                    if (i == 0 && Defect.on('d1-circle-colour')) item = item.copyWith(color: 0xFFE57373);
                    return ListRow(
                      item: item,
                      dark: p.dark,
                      is24: _is24,
                      hideTime: i == 0 && Defect.on('d2-no-time'),
                      onTap: () => Navigator.of(context).push(MinimalApp.page(EditScreen(id: item.id), name: '/edit')),
                    );
                  },
                ),
              ),
            ],
          ),
          Positioned(
            right: fabMargin,
            bottom: fabMargin,
            child: Fab(
              // under another screen the list is not drawn; its FAB's shadow is not drawn either (PORT-LOG entry 23)
              shadow: _menuOpen || (ModalRoute.of(context)?.isCurrent ?? true),
              icon: 'ic_add_white_24dp',
              color: Palette.manifest.accent,
              onTap: () => Navigator.of(context).push(MinimalApp.page(const EditScreen(), name: '/add')),
            ),
          ),
        ],
      ),
    );
  }
}

/// list_circle_try.xml: a horizontal LinearLayout (gravity center, layout_marginBottom 1 dp) with the 45 dp circle (marginLeft 16 dp)
/// and a RelativeLayout (marginLeft 16 dp, weight 5, height ?android:listPreferredItemHeight = 64 dp on API 34, gravity center)
/// holding the title (16 sp, secondary_text / white, lines 1, maxLines 1 with a reminder else 2, ellipsize end, gravity start|bottom)
/// and the reminder time below it (12 sp, colorAccent). Row background white / DKGRAY (MainFragment.onBindViewHolder).
class ListRow extends StatelessWidget {
  const ListRow({
    super.key,
    required this.item,
    required this.dark,
    required this.is24,
    required this.onTap,
    this.hideTime = false,
  });
  final ToDo item;
  final bool dark, is24, hideTime;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final p = Palette(dark);
    final hasTime = item.hasReminder && item.date != null && !hideTime;
    final rowH = Defect.on('d3-row-height') ? dp(56) : dp(64);
    final gap = Defect.on('d13-row-gap') ? 0.0 : dp(1);
    return Padding(
      padding: EdgeInsets.only(bottom: gap),
      child: Tap(
        onTap: onTap,
        child: ColoredBox(
          color: dark ? Palette.dkGray : Palette.white,
          child: SizedBox(
            height: rowH,
            child: Linear(
              vertical: false,
              main: G.center,
              cross: G.center,
              children: [
                LP(
                  width: Px(pxSize(45)),
                  height: Px(pxSize(45)),
                  margin: EdgeInsets.only(left: dp(16)),
                  child: LetterCircle(letter: item.text.isEmpty ? '' : item.text.substring(0, 1), color: Color(item.color)),
                ),
                LP(
                  width: const Px(0),
                  weight: 5,
                  height: Px((rowH * dpr).round()),
                  margin: EdgeInsets.only(left: dp(16)),
                  child: FloorCenter(
                    horizontal: false,
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        ViewText(
                          item.text,
                          sizeSp: 16,
                          color: dark ? Palette.white : Palette.secondaryText,
                          vGravity: VGravity.bottom,
                          maxLines: hasTime ? 1 : 2,
                          ellipsize: true,
                          matchWidth: true,
                        ),
                        if (hasTime)
                          ViewText(
                            formatDate(is24 ? 'MMM d, yyyy  k:mm' : 'MMM d, yyyy  h:mm a', local(item.date!)),
                            sizeSp: 12,
                            color: p.accent,
                            matchWidth: true,
                          ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// The AppCompat overflow popup (ListPopupWindow, overlapAnchor): its top on the overflow button's top (4 dp below the toolbar's
/// top: a 48 dp button centred in 56 dp), its end 4 dp from the screen's end (dropDownHorizontalOffset); items minWidth 196 dp,
/// height ?dropdownListPreferredItemHeight 48 dp, text TextAppearance.AppCompat.Menu 16 sp with 16 dp padding each side; background
/// the theme's colorBackground with 2 dp corners and elevation 16 dp (floating_window_z). A popup window: only it is in the
/// accessibility tree while it shows (the barrier blocks the list's semantics).
class OverflowMenuRoute extends PopupRoute<void> {
  OverflowMenuRoute(this.dark);
  final bool dark;

  @override
  Color? get barrierColor => null;
  @override
  bool get barrierDismissible => true;
  @override
  String? get barrierLabel => null;
  @override
  Duration get transitionDuration => Duration.zero;

  @override
  Widget buildPage(BuildContext context, Animation<double> a, Animation<double> b) {
    final p = Palette(dark);
    final entries = <(String, Widget)>[('Settings', const SettingsScreen()), ('About', const AboutScreen())];
    final shown = Defect.on('d5-menu-order') ? entries.reversed.toList() : entries;
    final nav = Navigator.of(context);
    return Stack(
      children: [
        Positioned(
          top: dp(4),
          right: dp(4),
          // the popup window's shadow: elevation 16 dp (floating_window_z), Android's light (shadow.dart)
          child: ElevationShadow(
            elevationDp: 16,
            radiusDp: 2,
            child: Material(
              color: p.background,
              borderRadius: BorderRadius.circular(dp(2)),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  for (final (t, screen) in shown)
                    Tap(
                      onTap: () {
                        nav.pop();
                        nav.push(MinimalApp.page(screen, name: t == 'About' ? '/about' : '/settings'));
                      },
                      // ListMenuItemView: 16 dp padding each side, the title TextView inside it is the accessibility node
                      child: SizedBox(
                        width: dp(196),
                        height: dp(48),
                        child: Padding(
                          padding: EdgeInsets.symmetric(horizontal: dp(16)),
                          child: FloorCenter(
                            horizontal: false,
                            child: SizedBox(
                              width: dp(196) - 2 * dp(16),
                              child: ViewText(t, sizeSp: 16, color: p.textPrimary, maxLines: 1, matchWidth: true),
                            ),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}
