package dev.rewriteanything.streaks

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.widthIn
import androidx.compose.runtime.rememberCoroutineScope
import kotlinx.coroutines.launch
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlin.math.floor
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.IntOffset
import kotlinx.coroutines.delay
import java.time.LocalDate

// lib/features of the original: today/today_screen.dart, stats/stats_screen.dart, habit/habit_detail_screen.dart, habit/add_habit_sheet.dart.

private val tabs = listOf(
    Destination("Today", "check_circle_outline_rounded", "check_circle_rounded"),
    Destination("Stats", "insights_outlined", "insights_rounded"),
)

/**
 * lib/features/shell.dart: below 840 dp the bottom NavigationBar, from 840 dp the NavigationRail with a 1 dp VerticalDivider
 * (LayoutBuilder on maxWidth). The habit page, the delete dialog and the sheet sit above it like the root Navigator's routes.
 */
@Composable
fun App(store: HabitStore, nav: Nav, top: Dp) {
    store.version
    BoxWithConstraints(Modifier.fillMaxSize().background(C.surface)) {
        val body: @Composable () -> Unit = { if (nav.tab == 0) TodayScreen(store, nav, top) else StatsScreen(store, top) }
        if (maxWidth < 840.dp) {
            Column(Modifier.fillMaxSize()) {
                Box(Modifier.weight(1f)) { body() }
                NavigationBar(tabs, nav.tab) { nav.tab = it }
            }
        } else {
            Row(Modifier.fillMaxSize()) {
                NavigationRail(tabs, nav.tab, top) { nav.tab = it }
                // VerticalDivider(width: 1): Material 3 divider colour outlineVariant, thickness 1
                Box(Modifier.width(1.dp).fillMaxHeight().background(C.outlineVariant))
                Box(Modifier.weight(1f)) { body() }
            }
        }
        nav.habit?.let { id ->
            HabitScreen(store, id, top, onBack = { nav.habit = null }, onDelete = { nav.confirmDelete = true })
            val habit = store.habits.firstOrNull { it.id == id }
            if (nav.confirmDelete && habit != null) {
                DeleteDialog(habit, onDone = { ok ->
                    nav.confirmDelete = false
                    if (ok) {
                        store.removeHabit(habit)
                        nav.habit = null
                    }
                })
            }
        }
        if (nav.sheet) NewHabitSheet(store, top, onClose = { nav.sheet = false })
    }
}

class Nav {
    var tab by mutableIntStateOf(0)
    var habit by mutableStateOf<String?>(null)
    var sheet by mutableStateOf(false)
    var confirmDelete by mutableStateOf(false)

    /** The proof's routes: `/`, `/stats`, `/habit/<id>`, `/new` (the original's route hook). */
    fun open(route: String) {
        val segs = route.replace(Regex("^[a-z][a-z0-9+.-]*://"), "").split('/').filter { it.isNotEmpty() }
        when (segs.firstOrNull()) {
            "stats" -> tab = 1
            "habit" -> habit = segs.getOrNull(1)
            "new" -> sheet = true
        }
    }
}

@Composable
fun TodayScreen(store: HabitStore, nav: Nav, top: Dp) {
    var selected by remember { mutableStateOf<LocalDate?>(null) }
    val day = selected ?: store.today
    val isToday = day == store.today
    val habits = store.habits
    Box(Modifier.fillMaxSize()) {
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
            LargeAppBar(top, if (isToday) "Today" else dateLong(day))
            Box(Modifier.flutterPadding(start = 20.dp, end = 20.dp, bottom = 12.dp)) { Summary(store, day) }
            Box(Modifier.flutterPadding(start = 20.dp, end = 20.dp, bottom = 16.dp)) { WeekStrip(store, day) { selected = it } }
            if (habits.isEmpty()) {
                Box(Modifier.fillMaxWidth().padding(top = 80.dp), contentAlignment = Alignment.Center) {
                    Txt("No habits yet. Tap \"New habit\".", Role.BodyMedium, C.onSurface)
                }
            } else {
                Column(Modifier.flutterPadding(start = 20.dp, end = 20.dp), verticalArrangement = flutterSpacedBy(10.dp)) {
                    for (h in habits) HabitTile(store, h, day) { nav.habit = h.id }
                }
            }
            Spacer(Modifier.height(96.dp))
        }
        ExtendedFab("add_rounded", "New habit", { nav.sheet = true }, Modifier.align(Alignment.BottomEnd).padding(16.dp))
    }
}

@Composable
private fun Summary(store: HabitStore, day: LocalDate) {
    val done = store.countOn(day)
    val total = store.habits.size
    val progress = store.progressOn(day)
    val percent = Math.round(progress * 100)
    val message = when {
        total == 0 -> "Add your first habit to get started."
        progress == 1.0 -> "All done. Great work!"
        progress >= 0.5 -> "More than halfway there."
        progress > 0 -> "Good start. Keep going."
        else -> "A small step counts. Start with one."
    }
    Card(Modifier.fillMaxWidth().label("$percent%\n$done of $total done\n$message"), color = C.primaryContainer) {
        // 20 + 92 + 20, fixed for the same pixel rounding as the habit tile
        Row(Modifier.height(132.dp.floored()).padding(horizontal = 20.dp), verticalAlignment = Alignment.CenterVertically) {
            ProgressRing(progress, C.primary, 92.dp) {
                Txt("$percent%", Role.TitleMedium, C.onPrimaryContainer, weight = 800)
            }
            Spacer(Modifier.width(20.dp))
            Column(Modifier.weight(1f)) {
                Txt("$done of $total done", Role.TitleLarge, C.onPrimaryContainer, weight = 800)
                Spacer(Modifier.height(4.dp))
                Txt(message, Role.BodyMedium, C.onPrimaryContainer)
            }
        }
    }
}

@Composable
private fun WeekStrip(store: HabitStore, selected: LocalDate, onSelect: (LocalDate) -> Unit) {
    val start = store.weekStart
    Row(Modifier.fillMaxWidth()) {
        for (i in 0 until 7) {
            val d = start.plusDays(i.toLong())
            val future = store.isFuture(d)
            val isSelected = d == selected
            Box(Modifier.weight(1f).padding(horizontal = 3.dp)) {
                Column(
                    Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(if (isSelected) C.primary else C.surfaceContainerLow)
                        .label("${weekdayLetter(d)}\n${d.dayOfMonth}")
                        .clickable(enabled = !future) { onSelect(d) }
                        .height(72.dp), // 10 + 52 + 10, fixed for the same pixel rounding as the habit tile
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                ) {
                    Txt(weekdayLetter(d), Role.LabelMedium, if (isSelected) C.onPrimary else C.onSurfaceVariant)
                    Spacer(Modifier.height(4.dp))
                    Txt("${d.dayOfMonth}", Role.TitleSmall, if (isSelected) C.onPrimary else if (future) C.outline else C.onSurface, weight = 800)
                    Spacer(Modifier.height(6.dp))
                    val dot = if (!future && store.progressOn(d) >= 1) (if (isSelected) C.onPrimary else C.primary) else Color.Transparent
                    Box(Modifier.size(6.dp).clip(CircleShape).background(dot))
                }
            }
        }
    }
}

@Composable
private fun HabitTile(store: HabitStore, habit: Habit, day: LocalDate, onOpen: () -> Unit) {
    val done = store.isDone(habit, day)
    val streak = store.streak(habit)
    val streakText = if (streak > 0) "${days(streak)} streak" else "No streak yet"
    Card(Modifier.fillMaxWidth()) {
        // Flutter's InkWell holds the check circle, so its label spans the whole card. A fixed 72 dp: Compose rounds each padding to
        // whole pixels (12 dp = 31.5 px becomes 32), which made the tile 1 px taller than Flutter's.
        Row(
            Modifier.fillMaxWidth().height(72.dp).label("${habit.name}\n$streakText").clickable(onClick = onOpen).padding(start = 14.dp, end = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(Modifier.weight(1f), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(48.dp).clip(RoundedCornerShape(16.dp)).background(habit.color.copy(alpha = 0.16f)), contentAlignment = Alignment.Center) {
                    Icon(habit.icon.icon, habit.color)
                }
                Spacer(Modifier.width(14.dp))
                Column(Modifier.weight(1f)) {
                    Txt(habit.name, Role.TitleMedium, if (done) C.onSurfaceVariant else C.onSurface, strike = if (done) C.onSurface else null, maxLines = 1)
                    Spacer(Modifier.height(2.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon("local_fire_department_rounded", if (streak > 0) C.primary else C.outline, size = 16.dp)
                        Spacer(Modifier.width(4.dp))
                        Txt(streakText, Role.BodySmall, C.onSurfaceVariant)
                    }
                }
            }
            CheckCircle(done, habit.color, !store.isFuture(day)) { store.toggle(habit, day) }
        }
    }
}

@Composable
fun StatsScreen(store: HabitStore, top: Dp) {
    val counts = store.countsPerDay()
    val labels = (6 downTo 0).map { weekdayShort(store.daysAgo(it)) }
    val ranked = store.habits.sortedByDescending { store.streak(it) }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        LargeAppBar(top, "Stats")
        Column(Modifier.padding(start = 20.dp, end = 20.dp, bottom = 32.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            SectionCard("Habits done, last 7 days", label = "Habits done, last 7 days\n" + counts.indices.joinToString("\n") { "${counts[it]}\n${labels[it]}" }) {
                MiniBars(counts, labels, C.primary, store.habits.size)
            }
            SectionCard("Consistency, last 12 weeks") { Heatmap(store.heatmap(), C.primary) }
            SectionCard("Top streaks") {
                for (h in ranked) {
                    // ListTile(contentPadding: zero): 56 dp, a 24 dp leading slot, the title 16 dp after it, bodyLarge
                    Row(Modifier.fillMaxWidth().height(56.dp).label("${h.name}\n${days(store.streak(h))}"), verticalAlignment = Alignment.CenterVertically) {
                        Icon(h.icon.icon, h.color)
                        Spacer(Modifier.width(16.dp))
                        Txt(h.name, Role.BodyLarge, C.onSurface, Modifier.weight(1f))
                        Txt(days(store.streak(h)), Role.TitleSmall, C.onSurface, weight = 800)
                    }
                }
                if (ranked.isEmpty()) Txt("Nothing to show yet.", Role.BodyMedium, C.onSurface)
            }
        }
    }
}

@Composable
fun HabitScreen(store: HabitStore, id: String, top: Dp, onBack: () -> Unit, onDelete: () -> Unit) {
    val habit = store.habits.firstOrNull { it.id == id }
    Column(Modifier.fillMaxSize().background(C.surface)) {
        if (habit == null) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { Txt("Habit not found", Role.BodyMedium, C.onSurface) }
            return@Column
        }
        TopBar(top, onBack) {
            // _confirmDelete: the habit goes only after "Delete" in the dialog
            IconButton("Delete habit", onDelete) { Icon("delete_outline_rounded", C.onSurfaceVariant) }
        }
        val goal = "Goal: ${if (habit.goalDays == 7) "every day" else "${habit.goalDays} days a week"}"
        val start = store.weekStart
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(start = 20.dp, end = 20.dp, bottom = 32.dp)) {
            Row(Modifier.fillMaxWidth().label("${habit.name}\n$goal"), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(56.dp).clip(RoundedCornerShape(18.dp)).background(habit.color.copy(alpha = 0.16f)), contentAlignment = Alignment.Center) {
                    Icon(habit.icon.icon, habit.color, size = 30.dp)
                }
                Spacer(Modifier.width(16.dp))
                Column(Modifier.weight(1f)) {
                    Txt(habit.name, Role.HeadlineSmall, C.onSurface)
                    Txt(goal, Role.BodyMedium, C.onSurfaceVariant)
                }
            }
            Spacer(Modifier.height(20.dp))
            // Flutter's Row keeps crossAxisAlignment.center: a shorter tile is centred, not stretched
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                StatTile("${store.streak(habit)}", "Current streak", "local_fire_department_rounded", habit.color, Modifier.weight(1f))
                StatTile("${store.bestStreak(habit)}", "Best streak", "emoji_events_rounded", habit.color, Modifier.weight(1f))
                StatTile("${Math.round(store.rate(habit) * 100)}%", "Last 30 days", "percent_rounded", habit.color, Modifier.weight(1f))
            }
            Spacer(Modifier.height(14.dp))
            val title = "This week: ${store.doneThisWeek(habit)} of ${habit.goalDays}"
            SectionCard(title, label = title + "\n" + (0 until 7).joinToString("\n") { weekdayLetter(start.plusDays(it.toLong())) }) {
                Row(Modifier.fillMaxWidth()) {
                    for (i in 0 until 7) {
                        val d = start.plusDays(i.toLong())
                        Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                            Txt(weekdayLetter(d), Role.LabelMedium, C.onSurfaceVariant)
                            CheckCircle(store.isDone(habit, d), habit.color, !store.isFuture(d)) { store.toggle(habit, d) }
                        }
                    }
                }
            }
            Spacer(Modifier.height(14.dp))
            SectionCard("Last 12 weeks") { Heatmap(store.heatmap(habit = habit), habit.color) }
        }
    }
}

/** showModalBottomSheet(isScrollControlled, useSafeArea, showDragHandle): scrim, radius 28, surfaceContainerLow, 48 dp handle area. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun NewHabitSheet(store: HabitStore, top: Dp, onClose: () -> Unit) {
    var name by remember { mutableStateOf("") }
    var icon by remember { mutableStateOf(HabitIcon.Water) }
    val colours = palette
    var color by remember { mutableStateOf(colours[0]) }
    var goal by remember { mutableIntStateOf(7) }
    var error by remember { mutableStateOf<String?>(null) }
    // The route animation: 250 ms in, 200 ms out, linear time t; the sheet slides by Easing.legacyDecelerate(t), the black54 barrier
    // fades by Curves.ease(t) (bottom_sheet.dart and ModalRoute.barrierCurve, Flutter 3.50.3).
    val t = remember { Animatable(0f) }
    val scope = rememberCoroutineScope()
    LaunchedEffect(Unit) { t.animateTo(1f, tween(250, easing = LinearEasing)) }
    val close: () -> Unit = {
        scope.launch {
            t.animateTo(0f, tween(200, easing = LinearEasing))
            onClose()
        }
    }
    BackHandler(onBack = close)
    val save = {
        val v = name.trim()
        when {
            v.isEmpty() -> error = "Give your habit a name"
            v.length > 30 -> error = "Keep it under 30 characters"
            else -> {
                store.addHabit(v, icon, color, goal)
                close()
            }
        }
    }
    Box(
        Modifier
            .fillMaxSize()
            .background(Color.Black.copy(alpha = 0.54f * EaseCurve.transform(t.value)))
            .clickable(indication = null, interactionSource = null, onClick = close)
            .padding(top = top),
    ) {
        Column(
            Modifier
                .align(Alignment.BottomCenter)
                .graphicsLayer { translationY = (1f - LegacyDecelerate.transform(t.value)) * size.height }
                .fillMaxWidth()
                // Flutter lays the sheet out in fractional pixels (626 dp tall here); Compose rounds every spacer and padding to whole
                // pixels, which made the sheet 2 px taller and its top 2 px higher. Capped at Flutter's height, the form scrolls.
                .heightIn(max = 626.dp)
                .clip(RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                .background(C.surfaceContainerLow)
                .clickable(indication = null, interactionSource = null) {},
        ) {
            Box(Modifier.fillMaxWidth().height(48.dp), contentAlignment = Alignment.Center) {
                Box(Modifier.size(48.dp).label("Dismiss").clickable(onClick = close), contentAlignment = Alignment.Center) {
                    Box(Modifier.size(32.dp, 4.dp).clip(RoundedCornerShape(2.dp)).background(C.onSurfaceVariant))
                }
            }
            Column(Modifier.verticalScroll(rememberScrollState()).flutterPadding(start = 20.dp, end = 20.dp, bottom = 20.dp)) {
                Txt("New habit", Role.HeadlineSmall, C.onSurface)
                Spacer(Modifier.height(16.dp))
                NameField(name, { error = null; name = it }, error, save)
                Spacer(Modifier.height(18.dp))
                Txt("Icon", Role.TitleSmall, C.onSurface)
                Spacer(Modifier.height(8.dp))
                val widths = chipWidths(HabitIcon.entries.map { it.label })
                FlutterWrap(widths, spacing = 8.dp, runSpacing = 8.dp, runHeight = 48.dp, originX = 20.dp) {
                    HabitIcon.entries.forEachIndexed { i, h -> Chip(h.label, h.icon, h == icon, widths[i]) { icon = h } }
                }
                Spacer(Modifier.height(18.dp))
                Txt("Color", Role.TitleSmall, C.onSurface)
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    for (p in colours) {
                        Box(Modifier.size(32.dp).clip(CircleShape).background(p).label("Color").clickable { color = p }, contentAlignment = Alignment.Center) {
                            if (p == color) Icon("check_rounded", Color.White, size = 18.dp)
                        }
                    }
                }
                // 18 dp less one pixel: each text line above rounds its height up (titleSmall's 20.02 dp is 52.55 px, drawn as 53), and by
                // here the form had drifted 1 px below Flutter's (run 51550319155)
                Spacer(Modifier.height(18.dp - 1.dp / 2.625f))
                Txt("Goal", Role.TitleSmall, C.onSurface)
                Spacer(Modifier.height(8.dp))
                Segmented(listOf(3 to "3 days", 5 to "5 days", 7 to "Every day"), goal) { goal = it }
                Spacer(Modifier.height(24.dp))
                Box(
                    Modifier.fillMaxWidth().height(52.dp).clip(RoundedCornerShape(16.dp)).background(C.primary).label("Add habit").clickable(onClick = save),
                    contentAlignment = Alignment.Center,
                ) {
                    Txt("Add habit", Role.LabelLarge, C.onPrimary)
                }
            }
        }
    }
}

/**
 * TextFormField with OutlineInputBorder, autofocused and empty: 56 dp, radius 4, a 2 dp primary outline, the label floated into the
 * outline (bodySmall, primary) and the hint in bodyLarge. Geometry of the Android Expo port proven on the same emulator.
 * The proof build opens no soft keyboard: the Flutter original starts no IME on the emulator (measured-on-emulator.md rule 10).
 */
@Composable
private fun NameField(value: String, onChange: (String) -> Unit, error: String?, onSubmit: () -> Unit) {
    var focused by remember { mutableStateOf(false) }
    val focus = remember { FocusRequester() }
    val border = if (error != null) C.error else if (focused) C.primary else C.outline
    Column {
        Box(Modifier.fillMaxWidth().height(56.dp)) {
            Box(Modifier.fillMaxSize().border(if (focused) 2.dp else 1.dp, border, RoundedCornerShape(4.dp)))
            BasicTextField(
                value,
                onChange,
                Modifier
                    .fillMaxWidth()
                    .padding(start = 16.dp, end = 16.dp, top = 16.dp)
                    .height(24.dp)
                    .semantics { contentDescription = "Name" }
                    .focusRequester(focus)
                    .onFocusChanged { focused = it.isFocused },
                textStyle = textStyle(Role.BodyLarge, C.onSurface),
                singleLine = true,
                cursorBrush = SolidColor(C.primary),
                keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
                decorationBox = { inner ->
                    Box {
                        if (value.isEmpty() && focused) Txt("e.g. Stretch for 10 minutes", Role.BodyLarge, C.onSurfaceVariant)
                        inner()
                    }
                },
            )
            Box(Modifier.padding(start = 12.5.dp).offset(y = (-7).dp).background(C.surfaceContainerLow).padding(horizontal = 4.dp)) {
                Txt("Name", Role.BodySmall, if (error != null) C.error else if (focused) C.primary else C.onSurfaceVariant)
            }
        }
        if (error != null) Box(Modifier.padding(start = 16.dp, top = 4.dp)) { Txt(error, Role.BodySmall, C.error) }
    }
    LaunchedEffect(Unit) { focus.requestFocus() }
    if (RWA_PROOF) HideKeyboard(focused)
}

/**
 * Each chip's layout slot from the label's fractional width, as Flutter sizes it (rounding each part made chips 1 to 2 px narrower):
 * the paddings, avatar, gap and label plus 0.4 dp (**calibrated** against the original's element frames, which are the slots: every
 * chip of run 51543988532 came out exactly 3.8 dp wider with 4.2 dp). The chip is drawn 1.2 dp wider than its slot, overflowing it
 * evenly (**calibrated** on the painted outlines: drawn at the slot width every chip was 3 px narrower than Flutter's, run 51532175591;
 * drawn 2.2 dp narrower, 9 px, run 51546281726).
 */
@Composable
private fun chipWidths(labels: List<String>): List<Dp> {
    val measurer = rememberTextMeasurer()
    val density = LocalDensity.current
    return remember(labels) {
        with(density) { labels.map { (8.7f + 20.2f + 8f + 16.7f + 0.4f).dp + measurer.measure(it, textStyle(Role.LabelLarge, C.onSurface)).multiParagraph.getLineRight(0).toDp() } }
    }
}

/** ChoiceChip with an avatar, as measured on the emulator: 37.7 dp inside a 48 dp tap target, radius 8. */
@Composable
private fun Chip(label: String, icon: String, selected: Boolean, width: Dp, onTap: () -> Unit) {
    Box(Modifier.size(width, 48.dp).label(label).clickable(onClick = onTap), contentAlignment = Alignment.Center) {
        Row(
            Modifier
                .requiredSize(width + 1.2.dp, 37.7.dp)
                // Flutter centres the 37.7 dp chip at a fractional y (13.52 px into the slot); Compose rounds it to 14 px, which put
                // every outline 1 px low (run 51554647879). The remainder is drawn back, as for x.
                .graphicsLayer { translationY = (48.dp.toPx() - 37.7.dp.toPx()) / 2f - Math.round((48.dp.toPx() - 37.7.dp.toPx()) / 2f) }
                .clip(RoundedCornerShape(8.dp))
                .background(if (selected) C.secondaryContainer else C.surface)
                .then(if (selected) Modifier else Modifier.border(1.dp, C.outlineVariant, RoundedCornerShape(8.dp)))
                .padding(start = 8.7.dp, end = 16.7.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.size(20.2.dp).clip(CircleShape).background(if (selected) C.chipAvatar else Color.Transparent), contentAlignment = Alignment.Center) {
                Icon(icon, if (selected) C.chipAvatarIcon else C.primary, size = 18.dp)
                if (selected) Icon("check_rounded", C.chipAvatarIcon, size = 18.dp)
            }
            Spacer(Modifier.width(8.dp))
            Txt(label, Role.LabelLarge, if (selected) C.onSecondaryContainer else C.onSurfaceVariant)
        }
    }
}

/**
 * SegmentedButton: 40 dp inside a 48 dp tap target, 1 dp outline, stadium ends, one 1 dp line between segments; segment widths as
 * measured on the emulator (84, 84.6 and 85.1 dp, each with its left line). Each segment draws its whole outline and overlaps the next by
 * 1 dp, so a shared line is drawn once in the same place.
 */
@Composable
private fun Segmented(options: List<Pair<Int, String>>, value: Int, onChange: (Int) -> Unit) {
    val widths = listOf(84f, 84.6f, 85.1f)
    // Flutter paints the outline from x = 52.5 px (20 dp); the floored sheet padding put it on 52, its lines 1 px left of Flutter's
    // (run 51548089742). The row is drawn shifted by the remainder, as the chips are (FlutterWrap).
    Row(Modifier.graphicsLayer { translationX = 20.dp.toPx() - floor(20.dp.toPx()) }) {
        options.forEachIndexed { i, (v, label) ->
            val first = i == 0
            val last = i == options.size - 1
            val shape = RoundedCornerShape(
                topStart = if (first) 20.dp else 0.dp,
                bottomStart = if (first) 20.dp else 0.dp,
                topEnd = if (last) 20.dp else 0.dp,
                bottomEnd = if (last) 20.dp else 0.dp,
            )
            Box(
                Modifier.offset(x = (-i).dp).width((widths[i] + if (last) 0f else 1f).dp).height(48.dp).label(label).clickable { onChange(v) },
                contentAlignment = Alignment.Center,
            ) {
                Box(
                    Modifier
                        .fillMaxWidth()
                        .height(40.dp)
                        .clip(shape)
                        .background(if (v == value) C.secondaryContainer else Color.Transparent)
                        .border(1.dp, C.outline, shape)
                        .padding(end = if (last) 0.dp else 1.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    // **calibrated**: Flutter's segment labels sit 3 px (1.14 dp) right of a centred label in every segment (run 51550319155)
                    Txt(label, Role.LabelLarge, if (v == value) C.onSecondaryContainer else C.onSurface, Modifier.offset(x = 1.14.dp))
                }
            }
        }
    }
}

/** Proof build only: no soft keyboard for the focused field (the original starts no IME on the emulator). */
@Composable
private fun HideKeyboard(focused: Boolean) {
    val keyboard = LocalSoftwareKeyboardController.current
    // focus asks for the IME on its own schedule: hiding it once could come first (run 51528022118 showed the IME bar), so the proof
    // build keeps hiding it for the first two seconds
    LaunchedEffect(focused) {
        if (focused) repeat(20) {
            keyboard?.hide()
            delay(100)
        }
    }
}

/**
 * showDialog + AlertDialog (Material 3) of _confirmDelete in habit_detail_screen.dart: a black54 barrier, the dialog fading in over
 * 150 ms (Curves.easeOut, the barrier by Curves.ease) and out the same way; a surfaceContainerHigh card, radius 28, centred with 40 / 24 dp
 * insets, at least 280 dp wide and as wide as its widest line (IntrinsicWidth); title headlineSmall 24 dp in, content bodyMedium 16 dp
 * below it and 24 dp above the actions; actions 24 dp in, 8 dp apart, end-aligned: TextButton "Cancel" and FilledButton "Delete"
 * (the original's theme: 52 dp high, radius 16). Tapping the barrier is Cancel. [onDone] gets true for Delete.
 */
@Composable
fun DeleteDialog(habit: Habit, onDone: (Boolean) -> Unit) {
    val t = remember { Animatable(0f) }
    val scope = rememberCoroutineScope()
    LaunchedEffect(Unit) { t.animateTo(1f, tween(150, easing = LinearEasing)) }
    val finish: (Boolean) -> Unit = { ok ->
        scope.launch {
            t.animateTo(0f, tween(150, easing = LinearEasing))
            onDone(ok)
        }
    }
    BackHandler { finish(false) }
    Box(
        Modifier
            .fillMaxSize()
            .background(Color.Black.copy(alpha = 0.54f * EaseCurve.transform(t.value)))
            .clickable(indication = null, interactionSource = null) { finish(false) }
            .padding(horizontal = 40.dp, vertical = 24.dp),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            Modifier
                .graphicsLayer { alpha = EaseOutCurve.transform(t.value) }
                .widthIn(min = 280.dp)
                .width(IntrinsicSize.Max)
                .clip(RoundedCornerShape(28.dp))
                .background(C.surfaceContainerHigh)
                .clickable(indication = null, interactionSource = null) {},
        ) {
            Txt("Delete habit?", Role.HeadlineSmall, C.onSurface, Modifier.padding(start = 24.dp, end = 24.dp, top = 24.dp))
            Txt("\"${habit.name}\" and its history will be removed.", Role.BodyMedium, C.onSurface, Modifier.padding(start = 24.dp, end = 24.dp, top = 16.dp, bottom = 24.dp))
            Row(
                Modifier.align(Alignment.End).padding(start = 24.dp, end = 24.dp, bottom = 24.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                // TextButton: at least 64 x 40, 12 dp side padding, labelLarge in primary
                Box(
                    Modifier.heightIn(min = 40.dp).widthIn(min = 64.dp).clip(RoundedCornerShape(20.dp)).label("Cancel").clickable { finish(false) }.padding(horizontal = 12.dp),
                    contentAlignment = Alignment.Center,
                ) { Txt("Cancel", Role.LabelLarge, C.primary) }
                // FilledButton with the original's filledButtonTheme: at least 64 x 52, radius 16, 24 dp side padding
                Box(
                    Modifier.heightIn(min = 52.dp).widthIn(min = 64.dp).clip(RoundedCornerShape(16.dp)).background(C.primary).label("Delete").clickable { finish(true) }.padding(horizontal = 24.dp),
                    contentAlignment = Alignment.Center,
                ) { Txt("Delete", Role.LabelLarge, C.onPrimary) }
            }
        }
    }
}
