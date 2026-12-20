// AddToDoActivity + AddToDoFragment (fragment_add_to_do.xml): the form for a new to-do and for editing one.
//
// Layout (fragment_add_to_do.xml): the toolbar (wrap), then a CoordinatorLayout holding a vertical LinearLayout with the title panel
// (0 dp, weight .5, colorPrimary, gravity center) around a TextInputLayout + EditText (50 dp, margins 32 dp), the description
// TextInputLayout (wrap, paddingTop 20 dp) + EditText (60 dp, margins 32 dp), and the reminder container (0 dp, weight 1.5): the
// "Remind me" row (0 dp, weight .5, margins 36 dp, marginTop 30 dp, gravity center) and the date block (0 dp, weight 1, margins
// 36 dp). The send FAB is anchored to the panel's bottom-right corner (marginEnd 16 dp).
//
// The window keeps the manifest's theme (CustomStyle.DarkTheme): AddToDoFragment calls setTheme after the window and its views are
// made, so the form is dark in light mode too; only the views the fragment colours in code (the reminder row's icon and text)
// follow the app's setting. The port draws what the original shows (layout.08).
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';

import '../dates.dart';
import '../defects.dart';
import '../drawables.dart';
import '../linear.dart';
import '../main.dart';
import '../palette.dart';
import '../platform.dart';
import '../px.dart';
import '../store.dart';
import '../view_text.dart';
import '../widgets.dart';
import 'date_picker.dart';

class EditScreen extends StatefulWidget {
  const EditScreen({super.key, this.id, this.openPicker = false});

  /// null: a new to-do (AddToDoActivity started from the FAB).
  final String? id;

  /// The route hook's `date`: the date field is clicked once the form is laid out (view.post(performClick)).
  final bool openPicker;

  @override
  State<EditScreen> createState() => _EditScreenState();
}

class _EditScreenState extends State<EditScreen> {
  late ToDo _original;
  final _title = TextEditingController();
  final _description = TextEditingController();
  final _titleFocus = FocusNode();
  final _descriptionFocus = FocusNode();
  final _panel = GlobalKey();

  /// The view right below the panel: its top is the panel's bottom (read without touching the panel's size during layout).
  final _belowPanel = GlobalKey();
  bool _hasReminder = false;
  int? _date;
  bool _picker = false;
  bool _is24 = false;
  bool _ready = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_ready) return;
    _ready = true;
    final store = StoreScope.of(context);
    final found = widget.id == null ? null : store.items.where((e) => e.id == widget.id).firstOrNull;
    // AddToDoActivity for a new item: a random Material colour (MainFragment); the route hook passes the default one instead
    _original = found ?? ToDo(text: '', color: randomMaterialColor(), id: randomId());
    _title.text = _original.text;
    _description.text = _original.description;
    _hasReminder = _original.hasReminder && _original.date != null;
    _date = _original.hasReminder ? _original.date : null;
    _title.addListener(() => setState(() {}));
    _description.addListener(() => setState(() {}));
    Platform.is24Hour().then((v) => mounted ? setState(() => _is24 = v) : null);
    // the form's window resizes for the keyboard (an activity with an editable field and no windowSoftInputMode)
    Platform.softInput(true);
    // onViewCreated: the title takes focus and the keyboard is forced open (toggleSoftInput SHOW_FORCED): Flutter's text input
    // connection shows it when the field takes focus
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      _titleFocus.requestFocus();
      // after Flutter's text input has attached to the focused field
      WidgetsBinding.instance.addPostFrameCallback((_) => fireAndForget(Ime.forceShow()));
      if (widget.openPicker) {
        // the route hook's performClick is posted after onViewCreated: the focus and the forced keyboard come first (layout.15)
        WidgetsBinding.instance.addPostFrameCallback((_) => mounted ? _openPicker() : null);
      }
    });
  }

  @override
  void dispose() {
    _title.dispose();
    _description.dispose();
    _titleFocus.dispose();
    _descriptionFocus.dispose();
    super.dispose();
  }

  /// onCheckedChanged: off clears the date; on with no date imagines the next full hour (setDateAndTimeEditText).
  void _toggleReminder() => setState(() {
    _hasReminder = !_hasReminder;
    if (!_hasReminder) {
      _date = null;
    } else if (_date == null) {
      final n = DateTime.now().add(const Duration(hours: 1));
      _date = DateTime(n.year, n.month, n.day, n.hour).millisecondsSinceEpoch;
    }
  });

  /// The date field's click: hideKeyboard(title), hideKeyboard(description), then the DatePickerDialog (a DialogFragment: its own
  /// window, dimmed 0.6 behind, the title keeps focus but no caret blinks under it).
  Future<void> _openPicker() async {
    fireAndForget(Ime.hide());
    setState(() => _picker = true);
    // the dialog window: dimmed 0.6 behind, a touch outside cancels it (Dialog.setCanceledOnTouchOutside), and the area outside
    // is not an accessibility node (a dismissible Flutter barrier is one, labelled "Dismiss")
    final dark = StoreScope.of(context).dark;
    final picked = await showDialog<DateTime>(
      context: context,
      barrierColor: Defect.on('d14-barrier-default') ? Colors.black54 : const Color(0x99000000),
      barrierDismissible: false,
      requestFocus: false,
      builder: (ctx) => Stack(
        children: [
          Positioned.fill(
            child: ExcludeSemantics(
              child: GestureDetector(behavior: HitTestBehavior.opaque, onTap: () => Navigator.of(ctx).pop()),
            ),
          ),
          // the dialog window is centred in the whole screen: a non-positioned Stack child gets loose constraints
          Positioned.fill(
            child: MinimalDatePicker(initial: local(_date ?? DateTime.now().millisecondsSinceEpoch), dark: dark),
          ),
        ],
      ),
    );
    if (!mounted) return;
    setState(() {
      _picker = false;
      if (picked != null) _setDate(picked);
    });
  }

  /// setDate: keeps the hour and minute; a day in the past is ignored.
  void _setDate(DateTime day) {
    final cur = local(_date ?? DateTime.now().millisecondsSinceEpoch);
    final next = DateTime(day.year, day.month, day.day, cur.hour, cur.minute);
    final today = DateTime.now();
    if (DateTime(day.year, day.month, day.day).isBefore(DateTime(today.year, today.month, today.day))) return;
    _date = next.millisecondsSinceEpoch;
  }

  void _close() {
    final nav = Navigator.of(context);
    if (nav.canPop()) {
      nav.pop();
    } else {
      SystemNavigator.pop();
    }
  }

  /// The send FAB: an empty title is refused; a reminder in the past cancels; else the item is saved with its first letter capitalised.
  void _save() {
    final text = _title.text;
    if (text.isEmpty) return;
    final store = StoreScope.of(context);
    if (_date != null && _date! < DateTime.now().millisecondsSinceEpoch) {
      _close();
      Ime.hide();
      return;
    }
    store.put(
      _original.copyWith(
        text: text[0].toUpperCase() + text.substring(1),
        description: _description.text,
        hasReminder: _hasReminder,
        date: () => _date,
      ),
    );
    _close();
    Ime.hide();
  }

  @override
  Widget build(BuildContext context) {
    final p = Palette(StoreScope.of(context).dark);
    const m = Palette.manifest;
    final keyboard = MediaQuery.viewInsetsOf(context).bottom;
    return ColoredBox(
      color: m.background,
      child: Padding(
        padding: EdgeInsets.only(bottom: keyboard),
        child: Stack(
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                AppToolbar(
                  nav: 'ic_clear_white_24dp',
                  navTint: Palette.white,
                  onNav: () {
                    _close();
                    Ime.hide();
                  },
                ),
                Expanded(
                  child: Linear(
                    vertical: true,
                    children: [
                      LP(
                        width: match,
                        height: const Px(0),
                        weight: .5,
                        child: ColoredBox(
                          key: _panel,
                          color: Palette.primary,
                          child: Linear(
                            vertical: true,
                            main: G.center,
                            cross: G.center,
                            children: [
                              LP(
                                width: match,
                                child: TextInputLayout(
                                  hint: Defect.on('d6-hint') ? 'Name' : 'Title',
                                  controller: _title,
                                  focus: _titleFocus,
                                  fieldHeightDp: 50,
                                  maxLength: 30,
                                  labelColor: Palette.white,
                                  // the caret's tint (colorControlActivated) resolves when it is drawn, after setTheme: the app's accent;
                                  // under the picker's window no caret is drawn
                                  caret: _picker ? null : p.accent,
                                  focusedLine: true,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      LP(
                        width: match,
                        child: Padding(
                          key: _belowPanel,
                          padding: EdgeInsets.zero,
                          child: TextInputLayout(
                            // paddingTop 20 dp is the TextInputLayout's own: inside its accessibility box
                            paddingTopDp: 20,
                            hint: 'Description',
                            controller: _description,
                            focus: _descriptionFocus,
                            fieldHeightDp: 60,
                            labelColor: Palette.white,
                            caret: null,
                            focusedLine: false,
                          ),
                        ),
                      ),
                      LP(
                        width: match,
                        height: const Px(0),
                        weight: 1.5,
                        child: Linear(
                          vertical: true,
                          children: [
                            LP(
                              width: match,
                              height: const Px(0),
                              weight: .5,
                              margin: EdgeInsets.only(left: dp(36), right: dp(36), top: dp(30)),
                              child: _ReminderRow(
                                dark: p.dark,
                                on: _hasReminder && !Defect.on('d7-switch-off'),
                                onToggle: _toggleReminder,
                              ),
                            ),
                            LP(
                              width: match,
                              height: const Px(0),
                              weight: 1,
                              margin: EdgeInsets.only(left: dp(36), right: dp(36)),
                              child: _DateBlock(date: _hasReminder ? _date : null, is24: _is24, onDate: _openPicker),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            // CoordinatorLayout anchor bottom|right: placed in the same layout pass as the panel, from its laid-out bottom
            Positioned.fill(
              child: _AnchorToPanel(
                panel: _belowPanel,
                marginRightPx: pxSize(16),
                child: Fab(icon: 'ic_send_white_18dp', color: m.accent, onTap: _save),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// abc_edit_text_material: an InsetDrawable (4 / 10 / 4 / 7 dp, read with getDimensionPixelOffset: truncated, layout.18) around the
/// abc_textfield 9-patch, tinted colorControlNormal or, focused, colorControlActivated. The EditText's padding is the drawable's:
/// the insets plus the 9-patch's own padding.
EdgeInsets editTextInsetsPx() =>
    EdgeInsets.fromLTRB(pxOffset(4).toDouble(), pxOffset(10).toDouble(), pxOffset(4).toDouble(), pxOffset(7).toDouble());

EdgeInsets editTextPaddingPx() {
  final i = editTextInsetsPx();
  final n = Drawables.get('abc_textfield_default_mtrl_alpha.9').nine!;
  return EdgeInsets.fromLTRB(i.left + n.padding[0], i.top + n.padding[1], i.right + n.padding[2], i.bottom + n.padding[3]);
}

/// design 23.1 TextInputLayout (a vertical LinearLayout) around an EditText. The EditText's top margin is the collapsed label's
/// height, (int) -ascent of a 14 sp paint (hintTextAppearance TextAppearance.AppCompat, TextInputLayout.updateEditTextMargin).
/// The hint is drawn by CollapsingTextHelper: collapsed (the field has text or focus) at x = EditText left + its compound padding
/// left, baseline at -ascent; expanded (empty, not focused) at the EditText's text size, baseline on the EditText's bottom minus its
/// compound padding bottom (gravity bottom). Colours: collapsed = hintTextAppearance's (FloatingLabelTextAppearance: white),
/// expanded = the EditText's hint colour (the dark theme's textColorHint: white at 0.7). The layout is the accessibility node that
/// carries the hint; the EditText carries its text.
class TextInputLayout extends StatelessWidget {
  const TextInputLayout({
    super.key,
    required this.hint,
    required this.controller,
    required this.focus,
    required this.fieldHeightDp,
    required this.labelColor,
    required this.caret,
    required this.focusedLine,
    this.maxLength,
    this.paddingTopDp = 0,
  });
  final double paddingTopDp;
  final String hint;
  final TextEditingController controller;
  final FocusNode focus;
  final double fieldHeightDp;
  final Color labelColor;
  final Color? caret;
  final bool focusedLine;
  final int? maxLength;

  @override
  Widget build(BuildContext context) {
    TextLayoutsScope.watch(context);
    final pad = editTextPaddingPx();
    final collapsed = controller.text.isNotEmpty || focus.hasFocus || focusedLine;
    final labelPx = TextLayouts.instance.get(
      TextRequest(text: hint, sizePx: textPx(14, dpr), face: Face.regular, widthPx: -1, exact: false, includePad: false),
    );
    // -ascent of the 14 sp paint: the label layout without font padding has its baseline there
    final labelH = labelPx == null ? 0 : labelPx.lines.first.baseline;
    return Semantics(
      container: true,
      label: hint,
      child: Linear(
        vertical: true,
        padding: EdgeInsets.only(top: dp(paddingTopDp)),
        children: [
          LP(
            width: match,
            height: Px(labelH),
            child: collapsed
                ? Padding(
                    padding: EdgeInsets.only(left: dp(32) + lg(pad.left.round())),
                    child: Align(
                      alignment: Alignment.topLeft,
                      child: ViewText(hint, sizeSp: 14, color: labelColor, includePad: false, semanticsLabel: null),
                    ),
                  )
                : const SizedBox.shrink(),
          ),
          LP(
            width: match,
            height: Px(pxSize(fieldHeightDp)),
            margin: EdgeInsets.only(left: dp(32), right: dp(32)),
            child: EditTextBox(
              controller: controller,
              focus: focus,
              sizeSp: 18,
              color: Palette.white,
              line: focusedLine ? Palette.manifest.accent : Palette.manifest.textSecondary,
              activated: focusedLine,
              vGravity: VGravity.bottom,
              caret: caret,
              maxLines: 3,
              maxLength: maxLength,
              expandedHint: collapsed ? null : hint,
              hintColor: const Color(0xB3FFFFFF),
            ),
          ),
        ],
      ),
    );
  }
}

/// An EditText: its background drawable, its text drawn like a TextView at the drawable's padding with the field's gravity, a focused
/// field's caret (Editor), and a Flutter EditableText over it for input, focus and the accessibility node (its text). The
/// EditableText paints nothing itself.
class EditTextBox extends StatelessWidget {
  const EditTextBox({
    super.key,
    this.controller,
    this.focus,
    this.text,
    required this.sizeSp,
    required this.color,
    required this.line,
    this.activated = false,
    required this.vGravity,
    this.hGravity = HGravity.start,
    this.caret,
    this.maxLines,
    this.maxLength,
    this.expandedHint,
    this.hintColor,
    this.onTap,
    this.wrapHeight = false,
  });
  final TextEditingController? controller;
  final FocusNode? focus;

  /// A read-only field (focusable false): its text, no input.
  final String? text;
  final double sizeSp;
  final Color color, line;
  final bool activated, wrapHeight;
  final VGravity vGravity;
  final HGravity hGravity;
  final Color? caret, hintColor;
  final int? maxLines, maxLength;
  final String? expandedHint;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final pad = editTextPaddingPx();
    final ins = editTextInsetsPx();
    final value = controller?.text ?? text ?? '';
    final shown = ViewText(
      value,
      sizeSp: sizeSp,
      color: color,
      padPx: pad,
      vGravity: vGravity,
      hGravity: hGravity,
      maxLines: maxLines,
      matchWidth: true,
      scrollToGravity: controller != null,
      caret: caret,
      semanticsLabel: controller == null ? '' : null,
    );
    final bg = Positioned.fill(
      child: DrawableBox(
        activated ? 'abc_textfield_activated_mtrl_alpha.9' : 'abc_textfield_default_mtrl_alpha.9',
        tint: line,
        centred: false,
        insetsPx: ins,
      ),
    );
    Widget box;
    if (wrapHeight) {
      box = Stack(children: [bg, shown]);
    } else {
      box = Stack(
        fit: StackFit.expand,
        children: [
          bg,
          shown,
          if (expandedHint != null) _ExpandedHint(hint: expandedHint!, color: hintColor!, sizeSp: sizeSp, pad: pad),
          if (controller != null)
            EditableText(
              controller: controller!,
              focusNode: focus!,
              style: const TextStyle(color: Color(0x00000000), fontSize: 1),
              cursorColor: const Color(0x00000000),
              backgroundCursorColor: const Color(0x00000000),
              cursorOpacityAnimates: false,
              showCursor: false,
              maxLines: maxLines,
              minLines: 1,
              expands: false,
              textCapitalization: TextCapitalization.sentences,
              inputFormatters: [if (maxLength != null) LengthLimitingTextInputFormatter(maxLength)],
              keyboardType: TextInputType.multiline,
              selectionColor: const Color(0x00000000),
              enableInteractiveSelection: false,
            ),
        ],
      );
    }
    // the EditText is its own node, inside the TextInputLayout's (which carries the hint)
    box = Semantics(container: true, child: box);
    return onTap == null ? box : Tap(onTap: onTap, child: box);
  }
}

/// The expanded hint: baseline on the EditText's bottom minus its compound padding bottom, x at its compound padding left.
class _ExpandedHint extends StatelessWidget {
  const _ExpandedHint({required this.hint, required this.color, required this.sizeSp, required this.pad});
  final String hint;
  final Color color;
  final double sizeSp;
  final EdgeInsets pad;

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, c) {
      final h = (c.maxHeight * dpr).round();
      return _AtBaseline(
        x: pad.left,
        baselinePx: h - pad.bottom,
        child: ViewText(hint, sizeSp: sizeSp, color: color, includePad: false, semanticsLabel: null),
      );
    },
  );
}

class _AtBaseline extends SingleChildRenderObjectWidget {
  const _AtBaseline({required this.x, required this.baselinePx, super.child});
  final double x, baselinePx;

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderAtBaseline(x, baselinePx);

  @override
  void updateRenderObject(BuildContext context, _RenderAtBaseline r) {
    r
      ..x = x
      ..b = baselinePx
      ..markNeedsLayout();
  }
}

class _RenderAtBaseline extends RenderShiftedBox {
  _RenderAtBaseline(this.x, this.b) : super(null);
  double x, b;

  @override
  void performLayout() {
    size = constraints.biggest;
    final c = child!;
    c.layout(const BoxConstraints(), parentUsesSize: true);
    final base = c.getDistanceToBaseline(TextBaseline.alphabetic) ?? 0;
    (c.parentData! as BoxParentData).offset = Offset(x / dpr, (b - (base * dpr).round()) / dpr);
  }
}

/// The "Remind me" row: a horizontal LinearLayout (gravity center) with the alarm ImageButton (0 dp, weight .4, padding 8 dp,
/// scaleType CENTER from Widget.ImageButton), "Remind Me" (0 dp, weight 2, padding 8 dp, 16 sp), the SwitchCompat (0 dp, weight 1, padding 8 dp) and the copy
/// Button (0 dp, weight .37, height 28 dp, margin 8 dp, the content_copy vector tinted grey600). The fragment colours the icon and
/// the text from the app's setting (dark: the white alarm icon and white text).
class _ReminderRow extends StatelessWidget {
  const _ReminderRow({required this.dark, required this.on, required this.onToggle});
  final bool dark, on;
  final VoidCallback onToggle;

  @override
  Widget build(BuildContext context) => Linear(
    vertical: false,
    main: G.center,
    cross: G.center,
    children: [
      LP(
        width: const Px(0),
        weight: .4,
        child: CenterImage(dark ? 'ic_alarm_add_white_24dp' : 'ic_add_alarm_grey_200_24dp', padPx: pxSize(8)),
      ),
      LP(
        width: const Px(0),
        weight: 2,
        child: ViewText(
          'Remind Me',
          sizeSp: 16,
          color: dark ? Palette.white : Palette.secondaryText,
          pad: const EdgeInsets.all(8),
          matchWidth: true,
        ),
      ),
      LP(
        width: const Px(0),
        weight: 1,
        child: Tap(
          label: on ? 'ON' : 'OFF',
          button: false,
          onTap: onToggle,
          child: SwitchCompat(on: on),
        ),
      ),
      LP(
        width: const Px(0),
        weight: .37,
        height: Px(pxSize(28)),
        margin: EdgeInsets.all(dp(8)),
        child: VectorBox(copyIconPath, color: Palette.foreground),
      ),
    ],
  );
}

/// SwitchCompat (appcompat 23.1 SwitchCompat.java): the thumb is abc_switch_thumb_material (the 9-patch frame _00001 off, _00012
/// on), tinted MULTIPLY (on: colorAccent, off: colorSwitchThumbNormal grey300); the track abc_switch_track_mtrl_alpha tinted SRC_IN
/// (on: colorAccent at 30 %, off: colorForeground at 30 %). onMeasure: thumb width = intrinsic width - its padding; switch width =
/// 2 thumbs + max(track padding, thumb optical insets) each side; height = max(track, thumb). onLayout: right edge at width -
/// paddingRight - optical inset right, top at (paddingTop + height - paddingBottom) / 2 - switchHeight / 2 for center_vertical. The
/// view's own height: its empty text line (14 sp) plus padding 8 dp, at least the switch's height. Colours of the inflation theme
/// (the manifest's dark one).
class SwitchCompat extends StatelessWidget {
  const SwitchCompat({super.key, required this.on});
  final bool on;

  @override
  Widget build(BuildContext context) {
    TextLayoutsScope.watch(context);
    final line = TextLayouts.instance.get(
      TextRequest(text: '', sizePx: textPx(14, dpr), face: Face.regular, widthPx: -1, exact: false),
    );
    final thumb = Drawables.get(on ? 'abc_btn_switch_to_on_mtrl_00012.9' : 'abc_btn_switch_to_on_mtrl_00001.9');
    final pad = pxSize(8);
    final h = [(line?.height ?? 0) + 2 * pad, thumb.height].reduce((a, b) => a > b ? a : b);
    return SizedBox(
      height: lg(h),
      child: CustomPaint(painter: _SwitchPainter(on, pad)),
    );
  }
}

class _SwitchPainter extends CustomPainter {
  _SwitchPainter(this.on, this.pad);
  final bool on;
  final int pad;

  @override
  void paint(Canvas canvas, Size size) {
    const m = Palette.manifest;
    final thumb = Drawables.get(on ? 'abc_btn_switch_to_on_mtrl_00012.9' : 'abc_btn_switch_to_on_mtrl_00001.9');
    final track = Drawables.get('abc_switch_track_mtrl_alpha.9');
    final tp = thumb.nine!.padding, trp = track.nine!.padding, ins = thumb.nine!.optical;
    final thumbWidth = thumb.width - tp[0] - tp[2];
    final padL = trp[0] > ins[0] ? trp[0] : ins[0];
    final padR = trp[2] > ins[2] ? trp[2] : ins[2];
    final switchWidth = 2 * thumbWidth + padL + padR;
    final switchHeight = track.height > thumb.height ? track.height : thumb.height;
    final w = (size.width * dpr).round(), h = (size.height * dpr).round();
    final optL = ins[0] - trp[0] > 0 ? ins[0] - trp[0] : 0;
    final optR = ins[2] - trp[2] > 0 ? ins[2] - trp[2] : 0;
    final right = w - pad - optR;
    final left = right - switchWidth + optL + optR;
    final top = (pad + h - pad) ~/ 2 - switchHeight ~/ 2;
    final bottom = top + switchHeight;
    final range = switchWidth - thumbWidth - trp[0] - trp[2] - ins[0] - ins[2];
    final thumbInitialLeft = left + (on ? (range + 0.5).floor() : 0) + trp[0];
    // the track moves in by the thumb's optical insets where they exceed its padding (SwitchCompat.draw)
    final trackRect = Rect.fromLTRB(
      (left + (ins[0] > trp[0] ? ins[0] - trp[0] : 0)).toDouble(),
      (top + (ins[1] > trp[1] ? ins[1] - trp[1] : 0)).toDouble(),
      (right - (ins[2] > trp[2] ? ins[2] - trp[2] : 0)).toDouble(),
      (bottom - (ins[3] > trp[3] ? ins[3] - trp[3] : 0)).toDouble(),
    );
    drawBitmap(canvas, track, trackRect, dpr, tint: (on ? m.accent : Palette.foreground).withValues(alpha: 0.3));
    final thumbRect = Rect.fromLTRB(
      (thumbInitialLeft - tp[0]).toDouble(),
      top.toDouble(),
      (thumbInitialLeft + thumbWidth + tp[2]).toDouble(),
      bottom.toDouble(),
    );
    drawBitmap(canvas, thumb, thumbRect, dpr, tint: on ? m.accent : Palette.grey300, multiply: true);
  }

  @override
  bool shouldRepaint(_SwitchPainter old) => old.on != on;
}

/// toDoEnterDateLinearLayout (0 dp, weight 1): a row (0 dp, weight 1, gravity top, baselineAligned) with the date EditText (weight
/// 1.5, gravity center, not focusable), "@" (weight .2, padding 4 dp, gravity center, colorAccent) and the time EditText (weight 1),
/// then the reminder TextView (0 dp, weight 2, 14 sp, secondary_text). INVISIBLE without a reminder: it keeps its space.
class _DateBlock extends StatelessWidget {
  const _DateBlock({required this.date, required this.is24, required this.onDate});
  final int? date;
  final bool is24;
  final VoidCallback onDate;

  @override
  Widget build(BuildContext context) {
    final d = date;
    if (d == null) return const SizedBox.expand();
    final t = local(d);
    const m = Palette.manifest;
    final dateText = formatDate(Defect.on('d12-date-format') ? 'MMM d, yyyy' : 'd MMM, yyyy', t);
    final timeText = formatDate(is24 ? 'k:mm' : 'h:mm a', t);
    final remind =
        'Reminder set for ${formatDate('d MMM, yyyy', t)}, ${formatDate(is24 ? 'k:mm' : 'h:mm', t)} ${is24 ? '' : formatDate('a', t)}';
    return Linear(
      vertical: true,
      children: [
        LP(
          width: match,
          height: const Px(0),
          weight: 1,
          child: Linear(
            vertical: false,
            children: [
              LP(
                width: const Px(0),
                weight: 1.5,
                child: EditTextBox(
                  text: dateText,
                  sizeSp: 18,
                  color: m.textPrimary,
                  line: m.textSecondary,
                  vGravity: VGravity.center,
                  hGravity: HGravity.center,
                  wrapHeight: true,
                  onTap: onDate,
                ),
              ),
              LP(
                width: const Px(0),
                weight: .2,
                child: ViewText(
                  '@',
                  sizeSp: 14,
                  color: m.accent,
                  hGravity: HGravity.center,
                  pad: const EdgeInsets.all(4),
                  matchWidth: true,
                ),
              ),
              LP(
                width: const Px(0),
                weight: 1,
                child: EditTextBox(
                  text: timeText,
                  sizeSp: 18,
                  color: m.textPrimary,
                  line: m.textSecondary,
                  vGravity: VGravity.center,
                  hGravity: HGravity.center,
                  wrapHeight: true,
                ),
              ),
            ],
          ),
        ),
        LP(
          width: match,
          height: const Px(0),
          weight: 2,
          child: ViewText(remind, sizeSp: 14, color: Palette.secondaryText, matchWidth: true),
        ),
      ],
    );
  }
}

/// Keeps `unawaited` in scope for fire-and-forget platform calls.
void fireAndForget(Future<void> f) => unawaited(f);

/// CoordinatorLayout's `layout_anchor` + `layout_anchorGravity="bottom|right"` with marginEnd: the child's centre on the anchor's
/// bottom edge (integer division), its right edge at the parent's right minus the margin. Laid out after the anchor in the same pass,
/// so it follows the panel when the window height changes (the keyboard).
class _AnchorToPanel extends SingleChildRenderObjectWidget {
  const _AnchorToPanel({required this.panel, required this.marginRightPx, super.child});
  final GlobalKey panel;
  final int marginRightPx;

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderAnchor(panel, marginRightPx);

  @override
  void updateRenderObject(BuildContext context, _RenderAnchor r) {
    r
      ..panel = panel
      ..margin = marginRightPx
      ..markNeedsLayout();
  }
}

class _RenderAnchor extends RenderShiftedBox {
  _RenderAnchor(this.panel, this.margin) : super(null);
  GlobalKey panel;
  int margin;

  @override
  void performLayout() {
    size = constraints.biggest;
    final c = child!;
    c.layout(const BoxConstraints(), parentUsesSize: true);
    final r = panel.currentContext?.findRenderObject() as RenderBox?;
    var bottomPx = 0;
    if (r != null && r.attached) {
      final g = r.localToGlobal(Offset.zero) - localToGlobal(Offset.zero);
      bottomPx = (g.dy * dpr).round();
    }
    final w = (size.width * dpr).round(), cw = (c.size.width * dpr).round(), ch = (c.size.height * dpr).round();
    (c.parentData! as BoxParentData).offset = Offset(lg(w - margin - cw), lg(bottomPx - ch ~/ 2));
  }

  @override
  bool hitTestSelf(Offset position) => false;
}
