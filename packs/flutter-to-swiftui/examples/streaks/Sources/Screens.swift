import SwiftUI

// lib/features of the original: today/today_screen.dart, stats/stats_screen.dart, habit/habit_detail_screen.dart, habit/add_habit_sheet.dart.

struct Insets {
    var top: CGFloat = 0, bottom: CGFloat = 0, keyboard: CGFloat = 0
}

struct TodayScreen: View {
    let store: HabitStore
    let nav: Nav
    let insets: Insets
    @State private var selected: Day?

    var body: some View {
        let day = selected ?? store.today
        let isToday = day == store.today
        ZStack(alignment: .bottomTrailing) {
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    LargeAppBar(top: insets.top, title: isToday ? "Today" : dateLong(day))
                    Summary(store: store, day: day).padding(.horizontal, 20).padding(.bottom, 12)
                    WeekStrip(store: store, selected: day) { selected = $0 }.padding(.horizontal, 20).padding(.bottom, 16)
                    if store.habits.isEmpty {
                        Txt("No habits yet. Tap \"New habit\".", .bodyMedium, C.onSurface).frame(maxWidth: .infinity).padding(.top, 80)
                    } else {
                        VStack(spacing: 10) {
                            ForEach(store.habits) { h in HabitTile(store: store, habit: h, day: day) { nav.habit = h.id } }
                        }
                        .padding(.horizontal, 20)
                    }
                    Spacer().frame(height: 96)
                }
            }
            .scrollIndicators(.hidden)
            ExtendedFab(icon: "add_rounded", label: "New habit") { nav.sheet = true }.padding(16)
        }
    }
}

private struct Summary: View {
    let store: HabitStore
    let day: Day
    var body: some View {
        let done = store.countOn(day)
        let total = store.habits.count
        let progress = store.progressOn(day)
        let percent = Int((progress * 100).rounded())
        let message = total == 0 ? "Add your first habit to get started."
            : progress == 1 ? "All done. Great work!"
            : progress >= 0.5 ? "More than halfway there."
            : progress > 0 ? "Good start. Keep going."
            : "A small step counts. Start with one."
        Card(color: C.primaryContainer) {
            HStack(spacing: 0) {
                ProgressRing(progress: progress, color: C.primary, size: 92) {
                    Txt("\(percent)%", .titleMedium, C.onPrimaryContainer, weight: 800)
                }
                Spacer().frame(width: 20)
                VStack(alignment: .leading, spacing: 0) {
                    Txt("\(done) of \(total) done", .titleLarge, C.onPrimaryContainer, weight: 800)
                    Spacer().frame(height: 4)
                    Txt(message, .bodyMedium, C.onPrimaryContainer)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .padding(20)
        }
        .label("\(percent)%\n\(done) of \(total) done\n\(message)")
    }
}

private struct WeekStrip: View {
    let store: HabitStore
    let selected: Day
    let onSelect: (Day) -> Void
    var body: some View {
        let start = store.weekStart
        HStack(spacing: 0) {
            ForEach(0..<7, id: \.self) { i in
                let d = start.adding(i)
                let future = store.isFuture(d)
                let sel = d == selected
                let dot: Color = !future && store.progressOn(d) >= 1 ? (sel ? C.onPrimary : C.primary) : .clear
                VStack(spacing: 0) {
                    Txt(weekdayLetter(d), .labelMedium, sel ? C.onPrimary : C.onSurfaceVariant)
                    Spacer().frame(height: 4)
                    Txt("\(d.dayOfMonth)", .titleSmall, sel ? C.onPrimary : future ? C.outline : C.onSurface, weight: 800)
                    Spacer().frame(height: 6)
                    Circle().fill(dot).frame(width: 6, height: 6)
                }
                // 10 + 52 + 10 pinned: the text lines' own heights made the cell 1 px taller than Flutter's
                .frame(maxWidth: .infinity, minHeight: 72, maxHeight: 72)
                .background(sel ? C.primary : C.surfaceContainerLow, in: RoundedRectangle(cornerRadius: 16, style: .circular))
                .contentShape(Rectangle())
                .onTapGesture { if !future { onSelect(d) } }
                .label("\(weekdayLetter(d))\n\(d.dayOfMonth)", button: true)
                .padding(.horizontal, 3)
            }
        }
    }
}

private struct HabitTile: View {
    let store: HabitStore
    let habit: Habit
    let day: Day
    let onOpen: () -> Void
    var body: some View {
        let done = store.isDone(habit, day)
        let streak = store.streak(habit)
        let streakText = streak > 0 ? "\(days(streak)) streak" : "No streak yet"
        Card {
            HStack(spacing: 0) {
                Icon(habit.icon.icon, habit.color)
                    .frame(width: 48, height: 48)
                    .background(habit.color.opacity(0.16), in: RoundedRectangle(cornerRadius: 16, style: .circular))
                Spacer().frame(width: 14)
                VStack(alignment: .leading, spacing: 0) {
                    Txt(habit.name, .titleMedium, done ? C.onSurfaceVariant : C.onSurface, strike: done ? C.onSurface : nil, lines: 1)
                    Spacer().frame(height: 2)
                    HStack(spacing: 0) {
                        Icon("local_fire_department_rounded", streak > 0 ? C.primary : C.outline, size: 16)
                        Spacer().frame(width: 4)
                        Txt(streakText, .bodySmall, C.onSurfaceVariant)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .accessibilityHidden(true)
                CheckCircle(checked: done, color: habit.color, enabled: !store.isFuture(day)) { store.toggle(habit, day) }
            }
            .padding(.leading, 14)
            .padding(.vertical, 12)
            .padding(.trailing, 8)
            // the tile's tap sits behind the row: on the row itself it made the row one element that took the switch's value,
            // so the check circle's node reported the whole tile's frame (run 51542643597)
            .background { Color.clear.contentShape(Rectangle()).onTapGesture(perform: onOpen).accessibilityHidden(true) }
        }
        // InkWell holds the CheckCircle: on iOS a container (its label first, then the switch; ios-widgets.md rule 3)
        .container("\(habit.name)\n\(streakText)", button: true)
    }
}

struct StatsScreen: View {
    let store: HabitStore
    let insets: Insets
    var body: some View {
        let counts = store.countsPerDay()
        let labels = (0..<7).reversed().map { weekdayShort(store.daysAgo($0)) }
        let ranked = store.habits.sorted { store.streak($0) > store.streak($1) }
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                LargeAppBar(top: insets.top, title: "Stats")
                VStack(spacing: 14) {
                    SectionCard(title: "Habits done, last 7 days") {
                        HStack(alignment: .bottom, spacing: 0) {
                            ForEach(0..<7, id: \.self) { i in
                                VStack(spacing: 0) {
                                    Txt("\(counts[i])", .labelSmall, C.onSurface)
                                    Spacer().frame(height: 4)
                                    RoundedRectangle(cornerRadius: 8, style: .circular)
                                        .fill(i == 6 ? C.primary : C.primary.opacity(0.35))
                                        .frame(height: 6 + 104 * CGFloat(counts[i]) / CGFloat(max(1, store.habits.count)))
                                        // AnimatedContainer(500 ms, Curves.easeOutCubic): a new count grows or shrinks the bar
                                        .animation(FlutterCurve.easeOutCubic.animation(0.5), value: counts[i])
                                        .padding(.horizontal, 6)
                                    Spacer().frame(height: 6)
                                    Txt(labels[i], .labelSmall, C.onSurfaceVariant)
                                }
                                .frame(maxWidth: .infinity)
                            }
                        }
                        .frame(height: 138, alignment: .bottom)
                    }
                    SectionCard(title: "Consistency, last 12 weeks") { Heatmap(weeks: store.heatmap(), color: C.primary, width: 393 - 76) }
                    SectionCard(title: "Top streaks") {
                        VStack(spacing: 0) {
                            ForEach(ranked) { h in
                                HStack(spacing: 0) {
                                    Icon(h.icon.icon, h.color)
                                    Spacer().frame(width: 16)
                                    Txt(h.name, .bodyLarge, C.onSurface).frame(maxWidth: .infinity, alignment: .leading)
                                    Txt(days(store.streak(h)), .titleSmall, C.onSurface, weight: 800)
                                }
                                .frame(height: 56)
                                .label("\(h.name)\n\(days(store.streak(h)))")
                            }
                        }
                    }
                }
                .padding(.horizontal, 20)
                .padding(.bottom, 32)
            }
        }
        .scrollIndicators(.hidden)
    }
}

struct HabitScreen: View {
    let store: HabitStore
    let id: String
    let insets: Insets
    let onBack: () -> Void
    let onDelete: () -> Void

    var body: some View {
        if let habit = store.habits.first(where: { $0.id == id }) {
            let goal = "Goal: \(habit.goalDays == 7 ? "every day" : "\(habit.goalDays) days a week")"
            let start = store.weekStart
            let title = "This week: \(store.doneThisWeek(habit)) of \(habit.goalDays)"
            VStack(spacing: 0) {
                TopBar(top: insets.top, onBack: onBack) {
                    IconButton(label: "Delete habit", onTap: onDelete) { Icon("delete_outline_rounded", C.onSurfaceVariant) }
                }
                ScrollView {
                    VStack(alignment: .leading, spacing: 0) {
                        HStack(spacing: 0) {
                            Icon(habit.icon.icon, habit.color, size: 30)
                                .frame(width: 56, height: 56)
                                .background(habit.color.opacity(0.16), in: RoundedRectangle(cornerRadius: 18, style: .circular))
                            Spacer().frame(width: 16)
                            VStack(alignment: .leading, spacing: 0) {
                                Txt(habit.name, .headlineSmall, C.onSurface)
                                Txt(goal, .bodyMedium, C.onSurfaceVariant)
                            }
                            .frame(maxWidth: .infinity, alignment: .leading)
                        }
                        .label("\(habit.name)\n\(goal)")
                        Spacer().frame(height: 20)
                        // Flutter's Row keeps crossAxisAlignment.center: a shorter tile is centred, not stretched
                        HStack(alignment: .center, spacing: 10) {
                            StatTile(value: "\(store.streak(habit))", label: "Current streak", icon: "local_fire_department_rounded", color: habit.color)
                            StatTile(value: "\(store.bestStreak(habit))", label: "Best streak", icon: "emoji_events_rounded", color: habit.color)
                            StatTile(value: "\(Int((store.rate(habit) * 100).rounded()))%", label: "Last 30 days", icon: "percent_rounded", color: habit.color)
                        }
                        Spacer().frame(height: 14)
                        SectionCard(title: title) {
                            HStack(spacing: 0) {
                                ForEach(0..<7, id: \.self) { i in
                                    let d = start.adding(i)
                                    VStack(spacing: 0) {
                                        Txt(weekdayLetter(d), .labelMedium, C.onSurfaceVariant).accessibilityHidden(true)
                                        CheckCircle(checked: store.isDone(habit, d), color: habit.color, enabled: !store.isFuture(d), width: min(34, (393 - 76) / 7 - 12)) { store.toggle(habit, d) }
                                    }
                                    .frame(maxWidth: .infinity)
                                }
                            }
                        }
                        .container("\(title)\n" + (0..<7).map { weekdayLetter(start.adding($0)) }.joined(separator: "\n"))
                        Spacer().frame(height: 14)
                        SectionCard(title: "Last 12 weeks") { Heatmap(weeks: store.heatmap(habit: habit), color: habit.color, width: 393 - 76) }
                            .label("Last 12 weeks")
                    }
                    .padding(.horizontal, 20)
                    .padding(.bottom, 32)
                }
                .scrollIndicators(.hidden)
            }
            .background(C.surface)
        } else {
            Txt("Habit not found", .bodyMedium, C.onSurface).frame(maxWidth: .infinity, maxHeight: .infinity).background(C.surface)
        }
    }
}

/// showModalBottomSheet(isScrollControlled, useSafeArea, showDragHandle): scrim, radius 28, surfaceContainerLow, a 48 pt handle area,
/// content padding LTRB(20, 0, 20, 20 + the keyboard): the sheet reaches the screen bottom with its own colour behind the keyboard, stays
/// below the top safe area, and the form scrolls inside what is left (ios-widgets.md rule 1).
struct NewHabitSheet: View {
    let store: HabitStore
    let insets: Insets
    let onClose: () -> Void
    @State private var name = ""
    @State private var icon = HabitIcon.water
    @State private var color = palette[0]
    @State private var goal = 7
    @State private var error: String?
    @State private var formHeight: CGFloat = 1000
    /// The route animation (bottom_sheet.dart and ModalRoute.barrierCurve, Flutter 3.50.3): the sheet slides in over 250 ms by
    /// Easing.legacyDecelerate and out over 200 ms by the same curve run backward; the black54 barrier fades by Curves.ease.
    @State private var shown = false

    private func close(then done: (() -> Void)? = nil) {
        withAnimation(FlutterCurve.legacyDecelerate.reversed.animation(0.2)) { shown = false } completion: {
            done?()
            onClose()
        }
    }

    var body: some View {
        ZStack(alignment: .bottom) {
            Color.black.opacity(shown ? 0.54 : 0)
                .animation(shown ? FlutterCurve.ease.animation(0.25) : FlutterCurve.ease.reversed.animation(0.2), value: shown)
                .onTapGesture { close() }
                .accessibilityHidden(true)
            if shown { sheet.transition(.move(edge: .bottom)) }
        }
        .onAppear { withAnimation(FlutterCurve.legacyDecelerate.animation(0.25)) { shown = true } }
    }

    private var sheet: some View {
            VStack(spacing: 0) {
                RoundedRectangle(cornerRadius: 2, style: .circular).fill(C.onSurfaceVariant).frame(width: 32, height: 4)
                    .frame(width: 48, height: 48).contentShape(Rectangle()).onTapGesture { close() }.label("Dismiss", button: true)
                // as tall as the form, or what is left above the keyboard (then the form scrolls)
                ScrollView {
                    form.onGeometryChange(for: CGFloat.self) { $0.size.height } action: { formHeight = $0 }
                }
                .scrollIndicators(.hidden)
                .scrollBounceBehavior(.basedOnSize)
                .frame(maxHeight: formHeight)
                Spacer().frame(height: 20 + insets.keyboard)
            }
            .frame(maxWidth: .infinity)
            .background(C.surfaceContainerLow, in: UnevenRoundedRectangle(topLeadingRadius: 28, topTrailingRadius: 28, style: .circular))
            .padding(.top, insets.top)
    }

    private var form: some View {
        VStack(alignment: .leading, spacing: 0) {
            Txt("New habit", .headlineSmall, C.onSurface, element: true)
            Spacer().frame(height: 16)
            NameField(value: $name, error: error) { save() }
            Spacer().frame(height: 18)
            Txt("Icon", .titleSmall, C.onSurface, element: true)
            Spacer().frame(height: 8)
            Flow(spacing: 8, runSpacing: 8) {
                ForEach(HabitIcon.allCases, id: \.self) { h in Chip(label: h.label, icon: h.icon, selected: h == icon) { icon = h } }
            }
            Spacer().frame(height: 18)
            Txt("Color", .titleSmall, C.onSurface, element: true)
            Spacer().frame(height: 8)
            HStack(spacing: 12) {
                ForEach(palette.indices, id: \.self) { i in
                    let p = palette[i]
                    Circle().fill(p).frame(width: 32, height: 32)
                        .overlay { if p == color { Icon("check_rounded", .white, size: 18) } }
                        .onTapGesture { color = p }
                        .label("Color", button: true)
                        .accessibilityAddTraits(p == color ? .isSelected : [])
                }
            }
            Spacer().frame(height: 18)
            Txt("Goal", .titleSmall, C.onSurface, element: true)
            Spacer().frame(height: 8)
            Segmented(options: [(3, "3 days"), (5, "5 days"), (7, "Every day")], value: goal) { goal = $0 }
            Spacer().frame(height: 24)
            Txt("Add habit", .labelLarge, C.onPrimary)
                .frame(maxWidth: .infinity, minHeight: 52, maxHeight: 52)
                .background(C.primary, in: RoundedRectangle(cornerRadius: 16, style: .circular))
                .contentShape(Rectangle())
                .onTapGesture(perform: save)
                .label("Add habit", button: true)
        }
        .padding(.horizontal, 20)
    }

    private func save() {
        let v = name.trimmingCharacters(in: .whitespaces)
        if v.isEmpty { error = "Give your habit a name"; return }
        if v.count > 30 { error = "Keep it under 30 characters"; return }
        close { store.addHabit(v, icon, color, goalDays: goal) }
    }
}

/// showDialog + AlertDialog (Material 3) of _confirmDelete in habit_detail_screen.dart: a black54 barrier, the dialog fading in over
/// 150 ms (Curves.easeOut, the barrier by Curves.ease) and out the same way; a surfaceContainerHigh card, radius 28, centred with
/// 40 / 24 pt insets, at least 280 pt wide; title headlineSmall 24 pt in, content bodyMedium 16 pt below it and 24 pt above the actions;
/// actions 24 pt in, 8 pt apart, end-aligned: TextButton "Cancel" and FilledButton "Delete" (the original's theme: 52 pt high,
/// radius 16). Tapping the barrier is Cancel. [onDone] gets true for Delete.
struct DeleteDialog: View {
    let habit: Habit
    let onDone: (Bool) -> Void
    @State private var shown = false

    private func finish(_ ok: Bool) {
        withAnimation(FlutterCurve.easeOut.reversed.animation(0.15)) { shown = false } completion: { onDone(ok) }
    }

    var body: some View {
        ZStack {
            Color.black.opacity(shown ? 0.54 : 0)
                .animation(shown ? FlutterCurve.ease.animation(0.15) : FlutterCurve.ease.reversed.animation(0.15), value: shown)
                .onTapGesture { finish(false) }
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 0) {
                Txt("Delete habit?", .headlineSmall, C.onSurface, element: true)
                    .padding(.horizontal, 24).padding(.top, 24)
                Txt("\"\(habit.name)\" and its history will be removed.", .bodyMedium, C.onSurface, element: true)
                    .padding(.horizontal, 24).padding(.top, 16).padding(.bottom, 24)
                HStack(spacing: 8) {
                    Spacer(minLength: 0)
                    // TextButton: at least 64 x 40, 12 pt side padding, labelLarge in primary
                    Txt("Cancel", .labelLarge, C.primary)
                        .padding(.horizontal, 12)
                        .frame(minWidth: 64, minHeight: 40)
                        .contentShape(Capsule())
                        .onTapGesture { finish(false) }
                        .label("Cancel", button: true)
                    // FilledButton with the original's filledButtonTheme: at least 64 x 52, radius 16, 24 pt side padding
                    Txt("Delete", .labelLarge, C.onPrimary)
                        .padding(.horizontal, 24)
                        .frame(minWidth: 64, minHeight: 52)
                        .background(C.primary, in: RoundedRectangle(cornerRadius: 16, style: .circular))
                        .contentShape(Rectangle())
                        .onTapGesture { finish(true) }
                        .label("Delete", button: true)
                }
                .padding(.horizontal, 24).padding(.bottom, 24)
            }
            .frame(minWidth: 280, alignment: .leading)
            .fixedSize(horizontal: false, vertical: true)
            .background(C.surfaceContainerHigh, in: RoundedRectangle(cornerRadius: 28, style: .circular))
            .padding(.horizontal, 40).padding(.vertical, 24)
            .opacity(shown ? 1 : 0)
        }
        .onAppear { withAnimation(FlutterCurve.easeOut.animation(0.15)) { shown = true } }
    }
}

/// TextFormField with OutlineInputBorder, autofocused and empty: 56 pt, radius 4, a 2 pt primary outline, the label floated into the
/// outline (bodySmall, primary), the hint in bodyLarge, the text 17 pt from the outer edge. One accessibility element covering the
/// decorator, labelled "Name\n<hint>" (ios-widgets.md rule 3). Capture mode (RWA_PROOF): UIKit's caret hidden and Flutter's iOS caret
/// drawn steadily (2 x 26 pt, radius 2, primary, at the start of the empty line; ios-original.md rule 2).
private struct NameField: View {
    @Binding var value: String
    let error: String?
    let onSubmit: () -> Void
    @FocusState private var focused: Bool
    private let hint = "e.g. Stretch for 10 minutes"

    var body: some View {
        let border = error != nil ? C.error : focused ? C.primary : C.outline
        VStack(alignment: .leading, spacing: 0) {
            ZStack(alignment: .topLeading) {
                RoundedRectangle(cornerRadius: 4, style: .circular).strokeBorder(border, lineWidth: focused ? 2 : 1)
                ZStack(alignment: .leading) {
                    if value.isEmpty && focused {
                        Text(hint).font(Font(flutterFont(.bodyLarge) as CTFont)).kerning(flutterKern(.bodyLarge)).foregroundStyle(C.onSurfaceVariant)
                            .accessibilityHidden(true)
                    }
                    TextField("", text: $value)
                        .font(Font(flutterFont(.bodyLarge) as CTFont))
                        .foregroundStyle(C.onSurface)
                        .focused($focused)
                        .textInputAutocapitalization(.sentences)
                        .submitLabel(.done)
                        .onSubmit(onSubmit)
                        .tint(steadyCaret ? .clear : C.primary)
                        .accessibilityLabel(value.isEmpty && focused ? "Name\n\(hint)" : "Name")
                }
                .padding(.horizontal, 17)
                .frame(height: 56)
                if steadyCaret {
                    RoundedRectangle(cornerRadius: 2, style: .circular).fill(C.primary).frame(width: 2, height: 26).offset(x: 17, y: 15)
                        .accessibilityHidden(true)
                }
                Txt("Name", .bodySmall, error != nil ? C.error : focused ? C.primary : C.onSurfaceVariant)
                    .padding(.horizontal, 4)
                    .background(C.surfaceContainerLow)
                    .offset(x: 12.5, y: -7)
                    .accessibilityHidden(true)
            }
            .frame(height: 56)
            // Flutter's text field node is the whole decorated box (353 x 56), not the editable line inside it; combined alone, the
            // floating label above the box made the frame 63 pt tall (run 51534820474)
            .lineBoxElement(true)
            .accessibilityElement(children: .combine)
            if let error { Txt(error, .bodySmall, C.error).padding(.leading, 16).padding(.top, 4) }
        }
        // autofocus: SwiftUI drops a focus set before the field is in a window, so it is set on the next turn of the run loop
        .task {
            try? await Task.sleep(for: .milliseconds(50))
            focused = true
        }
    }

    private var steadyCaret: Bool {
        #if RWA_PROOF
        return focused && value.isEmpty
        #else
        return false
        #endif
    }
}

/// ChoiceChip with an avatar (chip.dart, choice_chip.dart, 3.50.3; from the source, as in the iOS Expo port): content height = the
/// labelLarge line (20.02), the avatar that square, 8 pt chip padding, 8 pt label padding each side, the 1 pt border inset on every
/// side (transparent when selected); 38.02 pt inside a 48 pt tap target. Selected: secondaryContainer, the avatar and the check under
/// the selection scrim 0x60191919.
private struct Chip: View {
    let label: String, icon: String, selected: Bool
    let onTap: () -> Void
    var body: some View {
        let line = Role.labelLarge.line
        let scrim = Color(hex: 0x191919, alpha: Double(0x60) / 255)
        // the scrim over onSecondaryContainer of the current theme
        let glyph: Color = selected ? C.dyn(blend(0x60, 0x191919, over: 0x57432B), blend(0x60, 0x191919, over: 0xFCDDBD)) : C.primary
        HStack(spacing: 0) {
            ZStack {
                Circle().fill(selected ? scrim : .clear)
                Icon(icon, glyph, size: 18)
                if selected { Icon("check_rounded", glyph, size: 18) }
            }
            .frame(width: line, height: line)
            .background(selected ? C.secondaryContainer : .clear, in: Circle())
            Spacer().frame(width: 8)
            Txt(label, .labelLarge, selected ? C.onSecondaryContainer : C.onSurfaceVariant)
                .frame(width: textWidth(label, .labelLarge), alignment: .leading)
        }
        .padding(.leading, 8)
        .padding(.trailing, 16)
        .padding(1)
        .frame(height: 8 + line + 8 + 2)
        .background(selected ? C.secondaryContainer : C.surface, in: RoundedRectangle(cornerRadius: 8, style: .circular))
        .overlay(RoundedRectangle(cornerRadius: 8, style: .circular).strokeBorder(selected ? .clear : C.outlineVariant, lineWidth: 1))
        .frame(height: 48)
        .contentShape(Rectangle())
        .onTapGesture(perform: onTap)
        .label(label, button: true)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}

/// Color.alphaBlend of an ARGB foreground over an opaque background, as Flutter composes it (an RGB value).
func blend(_ a: Int, _ fg: UInt32, over bg: UInt32) -> UInt32 {
    let al = Double(a) / 255
    func ch(_ v: UInt32, _ s: UInt32) -> Double { Double((v >> s) & 0xFF) }
    let r = (ch(fg, 16) * al + ch(bg, 16) * (1 - al)).rounded()
    let g = (ch(fg, 8) * al + ch(bg, 8) * (1 - al)).rounded()
    let b = (ch(fg, 0) * al + ch(bg, 0) * (1 - al)).rounded()
    return UInt32(r) << 16 | UInt32(g) << 8 | UInt32(b)
}

/// SegmentedButton (segmented_button.dart, 3.50.3): every segment as wide as the widest label + 24, 40 pt inside a 48 pt tap target,
/// stadium ends, the outer 1 pt outline inside, each divider a 1 pt line centred on the boundary between two segments.
private struct Segmented: View {
    let options: [(Int, String)]
    let value: Int
    let onChange: (Int) -> Void
    var body: some View {
        let width = (options.map { textWidth($0.1, .labelLarge) }.max() ?? 0) + 24
        HStack(spacing: 0) {
            ForEach(options.indices, id: \.self) { i in
                let (v, label) = options[i]
                Txt(label, .labelLarge, v == value ? C.onSecondaryContainer : C.onSurface)
                    .frame(width: width, height: 40)
                    .background(v == value ? C.secondaryContainer : .clear)
                    .frame(height: 48)
                    .contentShape(Rectangle())
                    .onTapGesture { onChange(v) }
                    .label(label, button: true)
                    .accessibilityAddTraits(v == value ? .isSelected : [])
            }
        }
        .frame(height: 40)
        .clipShape(Capsule())
        .overlay(
            ZStack(alignment: .leading) {
                Capsule().strokeBorder(C.outline, lineWidth: 1)
                ForEach(1..<options.count, id: \.self) { i in
                    Rectangle().fill(C.outline).frame(width: 1, height: 40).offset(x: width * CGFloat(i) - 0.5)
                }
            }
        )
        .frame(height: 48)
    }
}

/// Flutter's Wrap: children left to right, `spacing` between them, a new run when the next would not fit, `runSpacing` between runs.
struct Flow: Layout {
    var spacing: CGFloat, runSpacing: CGFloat
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let rows = arrange(proposal.width ?? .infinity, subviews)
        return CGSize(width: proposal.width ?? rows.width, height: rows.height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for (i, p) in arrange(bounds.width, subviews).points.enumerated() {
            subviews[i].place(at: CGPoint(x: bounds.minX + p.x, y: bounds.minY + p.y), proposal: .unspecified)
        }
    }

    private func arrange(_ maxW: CGFloat, _ subviews: Subviews) -> (points: [CGPoint], width: CGFloat, height: CGFloat) {
        var pts: [CGPoint] = []
        var x: CGFloat = 0, y: CGFloat = 0, rowH: CGFloat = 0, w: CGFloat = 0
        for s in subviews {
            let size = s.sizeThatFits(.unspecified)
            if x > 0, x + size.width > maxW + 0.001 {
                x = 0
                y += rowH + runSpacing
                rowH = 0
            }
            pts.append(CGPoint(x: x, y: y))
            x += size.width + spacing
            w = max(w, x - spacing)
            rowH = max(rowH, size.height)
        }
        return (pts, w, y + rowH)
    }
}
