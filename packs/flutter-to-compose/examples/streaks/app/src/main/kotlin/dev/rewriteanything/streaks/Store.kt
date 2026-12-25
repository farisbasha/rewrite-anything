package dev.rewriteanything.streaks

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import java.time.LocalDate

// lib/data/models.dart and lib/data/habit_store.dart of the original, in plain Kotlin.

/** HabitIcon of the original: each value carries its icon and label. */
enum class HabitIcon(val icon: String, val label: String) {
    Water("water_drop_rounded", "Water"),
    Read("menu_book_rounded", "Read"),
    Run("directions_run_rounded", "Run"),
    Meditate("self_improvement_rounded", "Meditate"),
    Sleep("bedtime_rounded", "Sleep"),
    Code("code_rounded", "Code"),
    Food("restaurant_rounded", "Eat well"),
    Write("edit_note_rounded", "Journal"),
}

data class Habit(val id: String, val name: String, val icon: HabitIcon, val color: Color, val goalDays: Int = 7)

/** All app state in one object; `version` makes Compose read it again after a change (the original's notifyListeners). */
class HabitStore(private val clock: () -> LocalDate = { LocalDate.now() }, demo: Boolean = true) {
    var version by mutableIntStateOf(0)
        private set
    private val list = mutableListOf<Habit>()
    private val done = mutableMapOf<String, MutableSet<Long>>()
    private var nextId = 1

    init {
        if (demo) seed()
    }

    val habits: List<Habit> get() = version.let { list.toList() }
    val today: LocalDate get() = clock()
    fun daysAgo(n: Int): LocalDate = today.minusDays(n.toLong())

    /** Monday of the current week. */
    val weekStart: LocalDate get() = daysAgo(today.dayOfWeek.value - 1)

    private fun key(d: LocalDate) = d.toEpochDay()
    fun isFuture(day: LocalDate) = key(day) > key(today)
    fun isDone(h: Habit, day: LocalDate): Boolean = version.let { done[h.id]?.contains(key(day)) ?: false }

    fun setDone(h: Habit, day: LocalDate, value: Boolean) {
        if (isFuture(day)) return
        val set = done.getOrPut(h.id) { mutableSetOf() }
        val changed = if (value) set.add(key(day)) else set.remove(key(day))
        if (changed) version++
    }

    fun toggle(h: Habit, day: LocalDate) = setDone(h, day, !isDone(h, day))
    fun countOn(day: LocalDate) = habits.count { isDone(it, day) }
    fun progressOn(day: LocalDate): Double = if (habits.isEmpty()) 0.0 else countOn(day).toDouble() / habits.size

    /** Consecutive days up to today; a missing today counts from yesterday. */
    fun streak(h: Habit): Int {
        var day = today
        if (!isDone(h, day)) day = daysAgo(1)
        var count = 0
        while (isDone(h, day)) {
            count++
            day = day.minusDays(1)
        }
        return count
    }

    fun bestStreak(h: Habit): Int {
        var best = 0
        var run = 0
        var previous: Long? = null
        for (k in (done[h.id] ?: emptySet()).sorted()) {
            run = if (previous != null && k == previous + 1) run + 1 else 1
            if (run > best) best = run
            previous = k
        }
        return best
    }

    fun rate(h: Habit, days: Int = 30): Double = (0 until days).count { isDone(h, daysAgo(it)) }.toDouble() / days

    fun doneThisWeek(h: Habit): Int = (0 until today.dayOfWeek.value).count { isDone(h, today.minusDays(it.toLong())) }

    fun countsPerDay(days: Int = 7): List<Int> = (days - 1 downTo 0).map { countOn(daysAgo(it)) }

    /** One list of 7 (Mon..Sun) per week, oldest first; 0..1, or -1 for future days. */
    fun heatmap(weeks: Int = 12, habit: Habit? = null): List<List<Double>> {
        val start = weekStart.minusDays(((weeks - 1) * 7).toLong())
        return (0 until weeks).map { w ->
            (0 until 7).map { d ->
                val day = start.plusDays((w * 7 + d).toLong())
                when {
                    isFuture(day) -> -1.0
                    habit == null -> progressOn(day)
                    else -> if (isDone(habit, day)) 1.0 else 0.0
                }
            }
        }
    }

    fun addHabit(name: String, icon: HabitIcon, color: Color, goalDays: Int = 7): Habit {
        val h = Habit("h${nextId++}", name.trim(), icon, color, goalDays)
        list.add(h)
        version++
        return h
    }

    fun removeHabit(h: Habit) {
        list.removeAll { it.id == h.id }
        done.remove(h.id)
        version++
    }

    private fun seed() {
        val samples = listOf(
            Triple("Drink water", HabitIcon.Water, Color(0xFF3B82F6)) to 7,
            Triple("Read 20 pages", HabitIcon.Read, Color(0xFF8B5CF6)) to 5,
            Triple("Go for a run", HabitIcon.Run, Color(0xFFEF4444)) to 3,
            Triple("Meditate", HabitIcon.Meditate, Color(0xFF10B981)) to 7,
            Triple("Sleep before 11", HabitIcon.Sleep, Color(0xFFF59E0B)) to 5,
        )
        samples.forEachIndexed { index, (s, goal) ->
            val h = addHabit(s.first, s.second, s.third, goal)
            // the original's repeatable pattern (no randomness)
            for (d in 1..90) if ((d * (index + 2) + index * 5) % 9 < 6) setDone(h, daysAgo(d), true)
            if (index < 2) setDone(h, today, true)
        }
    }
}

private val weekdays = listOf("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")
private val months = listOf("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")
fun weekdayShort(d: LocalDate) = weekdays[d.dayOfWeek.value - 1]
fun weekdayLetter(d: LocalDate) = weekdayShort(d).substring(0, 1)
fun dateLong(d: LocalDate) = "${weekdayShort(d)}, ${months[d.monthValue - 1]} ${d.dayOfMonth}"
fun days(n: Int) = if (n == 1) "1 day" else "$n days"
