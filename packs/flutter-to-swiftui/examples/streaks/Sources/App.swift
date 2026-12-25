import SwiftUI
import UIKit

// lib/main.dart and lib/features/shell.dart: one store, light or dark from the system (themeMode: ThemeMode.system), the bottom
// NavigationBar (the NavigationRail from 840 pt), and the habit page, the delete dialog and the New habit sheet above it
// like the root Navigator's routes. Insets are applied by hand (Flutter draws edge to edge and pads with MediaQuery itself).

@Observable
final class Nav {
    var tab = 0
    var habit: String?
    var sheet = false
    var confirmDelete = false

    /// The proof's routes: `/`, `/stats`, `/habit/<id>`, `/new` (the original's route hook). `rwa prove` passes `-RwaRoute <path>`.
    func open(_ raw: String) {
        let path = raw.replacingOccurrences(of: #"^[a-z][a-z0-9+.-]*://"#, with: "", options: .regularExpression)
        let segs = path.split(separator: "/").map(String.init)
        switch segs.first {
        case "stats": tab = 1
        case "habit": habit = segs.count > 1 ? segs[1] : nil
        case "new": sheet = true
        default: break
        }
    }
}

/// The keyboard's height over the screen (MediaQuery.viewInsets.bottom).
@Observable
final class Keyboard {
    var height: CGFloat = 0
    private var token: NSObjectProtocol?
    init() {
        token = NotificationCenter.default.addObserver(forName: UIResponder.keyboardWillChangeFrameNotification, object: nil, queue: .main) { [weak self] n in
            guard let end = (n.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? NSValue)?.cgRectValue else { return }
            self?.height = max(0, UIScreen.main.bounds.height - end.minY)
        }
    }
}

private let tabs = [
    Destination(label: "Today", icon: "check_circle_outline_rounded", selected: "check_circle_rounded"),
    Destination(label: "Stats", icon: "insights_outlined", selected: "insights_rounded"),
]

@main
struct StreaksApp: App {
    @State private var store = HabitStore()
    @State private var nav: Nav = {
        let n = Nav()
        if let r = UserDefaults.standard.string(forKey: "RwaRoute") { n.open(r) }
        return n
    }()
    @State private var keyboard = Keyboard()

    var body: some Scene {
        WindowGroup {
            GeometryReader { geo in
                let insets = Insets(top: geo.safeAreaInsets.top, bottom: geo.safeAreaInsets.bottom, keyboard: keyboard.height)
                let content = Group {
                    if nav.tab == 0 { TodayScreen(store: store, nav: nav, insets: insets) } else { StatsScreen(store: store, insets: insets) }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                ZStack {
                    // shell.dart: the NavigationBar below 840 pt of width, the NavigationRail and a 1 pt VerticalDivider (outlineVariant) from 840
                    if geo.size.width < 840 {
                        VStack(spacing: 0) {
                            content
                            NavigationBar(items: tabs, index: nav.tab, bottom: insets.bottom) { nav.tab = $0 }
                        }
                    } else {
                        HStack(spacing: 0) {
                            NavigationRail(items: tabs, index: nav.tab, top: insets.top) { nav.tab = $0 }
                            C.outlineVariant.frame(width: 1)
                            content
                        }
                    }
                    if let id = nav.habit {
                        HabitScreen(store: store, id: id, insets: insets, onBack: { nav.habit = nil }, onDelete: { nav.confirmDelete = true })
                        if nav.confirmDelete, let habit = store.habits.first(where: { $0.id == id }) {
                            DeleteDialog(habit: habit) { ok in
                                nav.confirmDelete = false
                                if ok {
                                    store.removeHabit(habit)
                                    nav.habit = nil
                                }
                            }
                        }
                    }
                    if nav.sheet { NewHabitSheet(store: store, insets: insets) { nav.sheet = false } }
                }
                .background(C.surface)
                .ignoresSafeArea()
            }
            .ignoresSafeArea(.keyboard)
            .onOpenURL { nav.open($0.absoluteString) }
        }
    }
}
