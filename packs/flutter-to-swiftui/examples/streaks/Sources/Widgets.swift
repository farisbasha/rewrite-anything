import SwiftUI

// lib/core/widgets.dart and lib/core/charts.dart, plus the Material 3 pieces the screens use, sized as Flutter 3.50.3 sizes them on iOS.

extension View {
    /// One accessibility element with Flutter's merged label (the children's text joined with "\n").
    func label(_ text: String, button: Bool = false) -> some View {
        accessibilityElement(children: .ignore).accessibilityLabel(text).accessibilityAddTraits(button ? .isButton : [])
    }

    /// Flutter's iOS semantics container (SemanticsObjectContainer): the node's own label at its frame first, then its children.
    func container(_ text: String, button: Bool = false) -> some View {
        overlay(Color.clear.contentShape(Rectangle()).accessibilityElement().accessibilityLabel(text).accessibilityAddTraits(button ? .isButton : []))
            .accessibilityElement(children: .contain)
    }
}

/// Card: elevation 0, radius 20, margin 0, surfaceContainerLow (the original's CardTheme).
struct Card<Content: View>: View {
    var color: Color = C.surfaceContainerLow
    @ViewBuilder let content: Content
    var body: some View {
        content.background(color, in: RoundedRectangle(cornerRadius: 20, style: .circular))
    }
}

/// A titled card used on the Stats and detail pages: padding 18, titleMedium, 14 pt gap.
struct SectionCard<Content: View>: View {
    let title: String
    @ViewBuilder let content: Content
    var body: some View {
        Card {
            VStack(alignment: .leading, spacing: 0) {
                Txt(title, .titleMedium, C.onSurface)
                Spacer().frame(height: 14)
                content
            }
            .padding(18)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}

/// A big number with a caption.
struct StatTile: View {
    let value: String, label: String, icon: String, color: Color
    var body: some View {
        Card {
            VStack(alignment: .leading, spacing: 0) {
                Icon(icon, color)
                Spacer().frame(height: 10)
                Txt(value, .headlineSmall, C.onSurface, weight: 800)
                Txt(label, .bodySmall, C.onSurfaceVariant)
            }
            .padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .label("\(value)\n\(label)")
    }
}

/// Round check button: a 34 pt circle (narrower where its slot is) with a 2 pt border inside 6 pt of padding. On iOS Flutter exposes the checked node as a switch
/// (FlutterSwitchSemanticsObject: toggle traits, value 1 or 0; packs/flutter-to-expo/mappings/ios-widgets.md, rule 3).
struct CheckCircle: View {
    let checked: Bool, color: Color, enabled: Bool
    /// Container(width: 34) in a slot narrower than 46 pt is clamped to the slot minus the padding, and BoxShape.circle draws the
    /// shortest side (the week row: 317 / 7 = 45.3 pt slots, so 33.3 pt circles, centred in the 34 pt height)
    var width: CGFloat = 34
    let onTap: () -> Void
    var body: some View {
        // the original's pop: AnimatedContainer (fill, border) and AnimatedScale (the check, 0 to 1), 220 ms, Curves.easeOutBack;
        // a change animates, the first build does not
        ZStack {
            Circle().fill(checked ? color : .clear)
            Circle().strokeBorder(checked ? color : C.outlineVariant, lineWidth: 2)
            Icon("check_rounded", .white, size: 20).scaleEffect(checked ? 1 : 0.0001)
        }
        .animation(FlutterCurve.easeOutBack.animation(0.22), value: checked)
        .frame(width: width, height: 34)
        .padding(6)
        .contentShape(Rectangle())
        .onTapGesture { if enabled { onTap() } }
        .accessibilityElement(children: .ignore)
        .accessibilityAddTraits(.isToggle)
        .accessibilityValue(checked ? "1" : "0")
    }
}

/// SliverAppBar.large at rest: 152 pt below the status bar, headlineMedium title 16 pt from the left and 28 pt above the bottom.
struct LargeAppBar: View {
    let top: CGFloat, title: String
    var body: some View {
        Txt(title, .headlineMedium, C.onSurface, element: true)
            .padding(.leading, 16)
            .padding(.bottom, 28)
            .frame(maxWidth: .infinity, minHeight: top + 152, maxHeight: top + 152, alignment: .bottomLeading)
            .background(C.surface)
    }
}

/// The small AppBar of a pushed page: 56 pt below the status bar, back button (arrow_back_ios_new_rounded on iOS) at x 4.
struct TopBar<Actions: View>: View {
    let top: CGFloat
    let onBack: () -> Void
    @ViewBuilder let actions: Actions
    var body: some View {
        HStack(spacing: 0) {
            Spacer().frame(width: 4)
            IconButton(label: "Back", onTap: onBack) { Icon("arrow_back_ios_new_rounded", C.onSurface) }
            Spacer(minLength: 0)
            actions
        }
        .frame(height: 56)
        .padding(.top, top)
        .background(C.surface)
    }
}

struct IconButton<Content: View>: View {
    let label: String
    let onTap: () -> Void
    @ViewBuilder let content: Content
    var body: some View {
        content.frame(width: 48, height: 48).contentShape(Rectangle()).onTapGesture(perform: onTap).label(label, button: true)
    }
}

/// FloatingActionButton.extended: 56 pt high, radius 16, 16 pt before the icon, 8 between, 20 after the label, elevation 6.
/// Impeller's shadow on iOS: one gaussian, black at alpha 0.25, offset = elevation pt, sigma = elevation / sqrt(3) + 0.5 pt
/// (packs/flutter-to-expo/mappings/ios-rules.md, rule 3); a CALayer-style shadow radius is that sigma.
struct ExtendedFab: View {
    let icon: String?, label: String
    let onTap: () -> Void
    var body: some View {
        HStack(spacing: 0) {
            if let icon {
                Icon(icon, C.onPrimaryContainer)
                Spacer().frame(width: 8)
            }
            Txt(label, .labelLarge, C.onPrimaryContainer)
        }
        .padding(.leading, 16)
        .padding(.trailing, 20)
        .frame(height: 56)
        .background(
            RoundedRectangle(cornerRadius: 16, style: .circular).fill(C.primaryContainer)
                .shadow(color: .black.opacity(0.25), radius: 6 / 3.squareRoot() + 0.5, x: 0, y: 6)
        )
        .contentShape(Rectangle())
        .onTapGesture(perform: onTap)
        .label(label, button: true)
    }
}

struct Destination {
    let label: String, icon: String, selected: String
}

/// NavigationBar (Material 3) with the original's theme: 68 pt plus the bottom safe area (it wraps its items in SafeArea),
/// surfaceContainer, 64 x 32 indicator pill, label 4 pt below the icon.
struct NavigationBar: View {
    let items: [Destination]
    let index: Int
    let bottom: CGFloat
    let onSelect: (Int) -> Void
    var body: some View {
        let content = 32 + 4 + Role.labelMedium.line
        HStack(spacing: 0) {
            ForEach(items.indices, id: \.self) { i in
                let sel = i == index
                VStack(spacing: 0) {
                    Icon(sel ? items[i].selected : items[i].icon, sel ? C.onSecondaryContainer : C.onSurfaceVariant)
                        .frame(width: 64, height: 32)
                        .background(sel ? C.primaryContainer : .clear, in: RoundedRectangle(cornerRadius: 16, style: .circular))
                    Spacer().frame(height: 4)
                    Txt(items[i].label, .labelMedium, sel ? C.onSurface : C.onSurfaceVariant)
                    Spacer(minLength: 0)
                }
                .padding(.top, (68 - content) / 2)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .contentShape(Rectangle())
                .onTapGesture { onSelect(i) }
                .label("\(items[i].label)\nTab \(i + 1) of \(items.count)", button: true)
                .accessibilityAddTraits(sel ? .isSelected : [])
            }
        }
        .frame(height: 68)
        .padding(.bottom, bottom)
        .background(C.surfaceContainer)
    }
}

/// ProgressRing: a track circle and a round-capped arc from 12 o'clock, stroke 12.
/// NavigationRail (Material 3 defaults, labelType all; navigation_rail.dart of Flutter 3.50.3): 80 pt wide on surface, inside the safe
/// area, an 8 pt spacer, then each destination 8 pt in from the sides: a 56 x 32 stadium indicator in secondaryContainer behind the
/// 24 pt icon (onSecondaryContainer selected, onSurfaceVariant not), 4 pt, the labelMedium label in onSurface, 12 pt below.
struct NavigationRail: View {
    let items: [Destination]
    let index: Int
    let top: CGFloat
    let onSelect: (Int) -> Void
    var body: some View {
        VStack(spacing: 0) {
            ForEach(items.indices, id: \.self) { i in
                let sel = i == index
                VStack(spacing: 0) {
                    Icon(sel ? items[i].selected : items[i].icon, sel ? C.onSecondaryContainer : C.onSurfaceVariant)
                        .frame(width: 56, height: 32)
                        .background(sel ? C.secondaryContainer : .clear, in: Capsule())
                    Spacer().frame(height: 4)
                    Txt(items[i].label, .labelMedium, C.onSurface)
                    Spacer().frame(height: 12)
                }
                .frame(width: 80)
                .contentShape(Rectangle())
                .onTapGesture { onSelect(i) }
                .label("\(items[i].label)\nTab \(i + 1) of \(items.count)", button: true)
                .accessibilityAddTraits(sel ? .isSelected : [])
            }
            Spacer(minLength: 0)
        }
        .padding(.top, top + 8)
        .frame(width: 80)
        .frame(maxHeight: .infinity)
        .background(C.surface)
    }
}

/// The original's TweenAnimationBuilder (600 ms, Curves.easeOutCubic, no begin value): the first value at once, a change animated.
struct ProgressRing<Child: View>: View {
    let progress: Double, color: Color, size: CGFloat
    var stroke: CGFloat = 12
    @ViewBuilder let child: Child
    var body: some View {
        ZStack {
            RingArc(progress: 1, stroke: stroke, track: true).stroke(C.surfaceContainerHighest, lineWidth: stroke)
            RingArc(progress: progress, stroke: stroke)
                .stroke(color, style: StrokeStyle(lineWidth: stroke, lineCap: .round))
                .animation(FlutterCurve.easeOutCubic.animation(0.6), value: progress)
            child
        }
        .frame(width: size, height: size)
    }
}

/// The ring's path: the full track circle, or the arc from 12 o'clock (empty at 0).
struct RingArc: Shape {
    var progress: Double
    let stroke: CGFloat
    var track = false
    var animatableData: Double {
        get { progress }
        set { progress = newValue }
    }
    func path(in rect: CGRect) -> Path {
        let r = (min(rect.width, rect.height) - stroke) / 2
        let c = CGPoint(x: rect.midX, y: rect.midY)
        var p = Path()
        if track {
            p.addArc(center: c, radius: r, startAngle: .zero, endAngle: .degrees(360), clockwise: false)
        } else if progress > 0 {
            p.addArc(center: c, radius: r, startAngle: .degrees(-90), endAngle: .degrees(-90 + 360 * min(1, progress)), clockwise: false)
        }
        return p
    }
}

/// A contribution grid: one column per week, 4 pt gaps, cells with radius 0.28 x cell; height = 7 cells + 6 gaps.
struct Heatmap: View {
    let weeks: [[Double]], color: Color, width: CGFloat
    var body: some View {
        let gap: CGFloat = 4
        let cell = (width - gap * CGFloat(weeks.count - 1)) / CGFloat(weeks.count)
        Canvas { ctx, _ in
            for w in weeks.indices {
                for d in weeks[w].indices {
                    let v = weeks[w][d]
                    if v < 0 { continue }
                    let rect = CGRect(x: CGFloat(w) * (cell + gap), y: CGFloat(d) * (cell + gap), width: cell, height: cell)
                    let fill = v == 0 ? C.surfaceContainerHighest : color.opacity(0.25 + 0.75 * min(1, max(0, v)))
                    ctx.fill(Path(roundedRect: rect, cornerRadius: cell * 0.28, style: .circular), with: .color(fill))
                }
            }
        }
        .frame(width: width, height: cell * 7 + gap * 6)
    }
}
