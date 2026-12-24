import SwiftUI

// lib/data/models.dart and lib/data/habit_store.dart of the original, in plain Swift.

/// HabitIcon of the original: each value carries its icon and label.
enum HabitIcon: CaseIterable {
    case water, read, run, meditate, sleep, code, food, write

    var icon: String {
        switch self {
        case .water: "water_drop_rounded"
        case .read: "menu_book_rounded"
        case .run: "directions_run_rounded"
        case .meditate: "self_improvement_rounded"
        case .sleep: "bedtime_rounded"
        case .code: "code_rounded"
        case .food: "restaurant_rounded"
        case .write: "edit_note_rounded"
        }
    }

    var label: String {
        switch self {
        case .water: "Water"
        case .read: "Read"
        case .run: "Run"
        case .meditate: "Meditate"
        case .sleep: "Sleep"
        case .code: "Code"
        case .food: "Eat well"
        case .write: "Journal"
        }
    }
}

struct Habit: Identifiable, Equatable {
    let id: String
    let name: String
    let icon: HabitIcon
    let color: Color
    var goalDays = 7
}

/// A calendar day (year, month, day) in the device's calendar; the original ignores the time of day.
struct Day: Equatable, Hashable {
    let date: Date
    static let cal = Calendar(identifier: .gregorian)
    init(_ d: Date) { date = Day.cal.startOfDay(for: d) }
    func adding(_ n: Int) -> Day { Day(Day.cal.date(byAdding: .day, value: n, to: date)!) }
    /// Days since 1970 of the same calendar date in UTC (the original's key).
    var key: Int {
        let c = Day.cal.dateComponents([.year, .month, .day], from: date)
        var utc = Calendar(identifier: .gregorian)
        utc.timeZone = TimeZone(identifier: "UTC")!
        return Int(utc.date(from: c)!.timeIntervalSince1970 / 86400)
    }
    /// 1 = Monday ... 7 = Sunday, like Dart's DateTime.weekday.
    var weekday: Int { (Day.cal.component(.weekday, from: date) + 5) % 7 + 1 }
    var dayOfMonth: Int { Day.cal.component(.day, from: date) }
    var month: Int { Day.cal.component(.month, from: date) }
}

@Observable
final class HabitStore {
    private(set) var habits: [Habit] = []
    private var done: [String: Set<Int>] = [:]
    private var nextId = 1
    private let clock: () -> Date

    init(clock: @escaping () -> Date = { Date() }, demo: Bool = true) {
        self.clock = clock
        if demo { seed() }
    }

    var today: Day { Day(clock()) }
    func daysAgo(_ n: Int) -> Day { today.adding(-n) }
    /// Monday of the current week.
    var weekStart: Day { daysAgo(today.weekday - 1) }

    func isFuture(_ day: Day) -> Bool { day.key > today.key }
    func isDone(_ h: Habit, _ day: Day) -> Bool { done[h.id]?.contains(day.key) ?? false }

    func setDone(_ h: Habit, _ day: Day, _ value: Bool) {
        if isFuture(day) { return }
        var set = done[h.id] ?? []
        if value { set.insert(day.key) } else { set.remove(day.key) }
        done[h.id] = set
    }

    func toggle(_ h: Habit, _ day: Day) { setDone(h, day, !isDone(h, day)) }
    func countOn(_ day: Day) -> Int { habits.filter { isDone($0, day) }.count }
    func progressOn(_ day: Day) -> Double { habits.isEmpty ? 0 : Double(countOn(day)) / Double(habits.count) }

    /// Consecutive days up to today; a missing today counts from yesterday.
    func streak(_ h: Habit) -> Int {
        var day = today
        if !isDone(h, day) { day = daysAgo(1) }
        var count = 0
        while isDone(h, day) {
            count += 1
            day = day.adding(-1)
        }
        return count
    }

    func bestStreak(_ h: Habit) -> Int {
        var best = 0, run = 0
        var previous: Int?
        for k in (done[h.id] ?? []).sorted() {
            run = previous != nil && k == previous! + 1 ? run + 1 : 1
            best = max(best, run)
            previous = k
        }
        return best
    }

    func rate(_ h: Habit, days: Int = 30) -> Double {
        Double((0..<days).filter { isDone(h, daysAgo($0)) }.count) / Double(days)
    }

    func doneThisWeek(_ h: Habit) -> Int { (0..<today.weekday).filter { isDone(h, today.adding(-$0)) }.count }
    func countsPerDay(_ days: Int = 7) -> [Int] { (0..<days).reversed().map { countOn(daysAgo($0)) } }

    /// One list of 7 (Mon..Sun) per week, oldest first; 0..1, or -1 for future days.
    func heatmap(weeks: Int = 12, habit: Habit? = nil) -> [[Double]] {
        let start = weekStart.adding(-(weeks - 1) * 7)
        return (0..<weeks).map { w in
            (0..<7).map { d in
                let day = start.adding(w * 7 + d)
                if isFuture(day) { return -1 }
                if let habit { return isDone(habit, day) ? 1 : 0 }
                return progressOn(day)
            }
        }
    }

    @discardableResult
    func addHabit(_ name: String, _ icon: HabitIcon, _ color: Color, goalDays: Int = 7) -> Habit {
        let h = Habit(id: "h\(nextId)", name: name.trimmingCharacters(in: .whitespaces), icon: icon, color: color, goalDays: goalDays)
        nextId += 1
        habits.append(h)
        return h
    }

    func removeHabit(_ h: Habit) {
        habits.removeAll { $0.id == h.id }
        done[h.id] = nil
    }

    private func seed() {
        let samples: [(String, HabitIcon, Color, Int)] = [
            ("Drink water", .water, Color(hex: 0x3B82F6), 7),
            ("Read 20 pages", .read, Color(hex: 0x8B5CF6), 5),
            ("Go for a run", .run, Color(hex: 0xEF4444), 3),
            ("Meditate", .meditate, Color(hex: 0x10B981), 7),
            ("Sleep before 11", .sleep, Color(hex: 0xF59E0B), 5),
        ]
        for (index, s) in samples.enumerated() {
            let h = addHabit(s.0, s.1, s.2, goalDays: s.3)
            // the original's repeatable pattern (no randomness)
            for d in 1...90 where (d * (index + 2) + index * 5) % 9 < 6 { setDone(h, daysAgo(d), true) }
            if index < 2 { setDone(h, today, true) }
        }
    }
}

private let weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
private let months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
func weekdayShort(_ d: Day) -> String { weekdays[d.weekday - 1] }
func weekdayLetter(_ d: Day) -> String { String(weekdayShort(d).prefix(1)) }
func dateLong(_ d: Day) -> String { "\(weekdayShort(d)), \(months[d.month - 1]) \(d.dayOfMonth)" }
func days(_ n: Int) -> String { n == 1 ? "1 day" : "\(n) days" }
