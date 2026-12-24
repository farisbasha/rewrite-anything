package dev.rewriteanything.streaks

import android.graphics.BlurMaskFilter
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role as SemRole
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.toggleableState
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.constrainWidth
import androidx.compose.ui.unit.offset
import kotlin.math.ceil
import kotlin.math.floor
import androidx.compose.ui.unit.dp

// lib/core/widgets.dart and lib/core/charts.dart, plus the Material 3 pieces the screens use, sized as Flutter 3.50.3 sizes them.
// The Compose Material 3 library is not used: its defaults (navigation bar 80 dp, chip and FAB metrics) are not Flutter's.

/** A node with one merged label, as Flutter's semantics tree reports it (children's text joined with "\n"). */
fun Modifier.label(text: String): Modifier = clearAndSetSemantics { contentDescription = text }

/**
 * Padding placed where Flutter's fractional layout lands. Flutter keeps 20 dp (52.5 px at 2.625) fractional and the content it
 * paints falls on the lower pixel; Compose rounds each padding half up (53 px), so everything after it sat 1 px right or below.
 * Start and top are floored, end and bottom ceiled, so a box between two 52.5 px paddings keeps Flutter's width.
 */
fun Modifier.flutterPadding(start: Dp = 0.dp, top: Dp = 0.dp, end: Dp = 0.dp, bottom: Dp = 0.dp): Modifier = layout { m, c ->
    val l = floor(start.toPx()).toInt()
    val t = floor(top.toPx()).toInt()
    val h = l + ceil(end.toPx()).toInt()
    val v = t + ceil(bottom.toPx()).toInt()
    val p = m.measure(c.offset(-h, -v))
    layout(c.constrainWidth(p.width + h), c.constrainHeight(p.height + v)) { p.place(l, t) }
}

/** A Flutter height in whole pixels, floored: 132 dp is 346.5 px, which Flutter's next sibling starts after, and Compose rounds up. */
@Composable
fun Dp.floored(): Dp = with(LocalDensity.current) { floor(toPx()).toDp() }

/**
 * Column spacing as Flutter accumulates it: each child starts at the rounded sum of the sizes and fractional gaps before it
 * (10 dp is 26.25 px), not at a sum of gaps each rounded to 26 px.
 */
fun flutterSpacedBy(space: Dp): Arrangement.Vertical = object : Arrangement.Vertical {
    override val spacing = space
    override fun Density.arrange(totalSize: Int, sizes: IntArray, outPositions: IntArray) {
        var y = 0f
        sizes.forEachIndexed { i, s ->
            outPositions[i] = Math.round(y)
            y += s + space.toPx()
        }
    }
}

/**
 * Flutter's Wrap for children of known fractional widths. Flutter paints each child at its fractional x (the sum of the widths and gaps
 * before it, plus the wrap's own [originX], 20 dp = 52.5 px in the sheet): its outlines fall across pixels there. Each child is placed
 * on the whole pixel below that x and drawn shifted by the remainder, so its edges are anti-aliased where Flutter's are.
 */
@Composable
fun FlutterWrap(widths: List<Dp>, spacing: Dp, runSpacing: Dp, runHeight: Dp, originX: Dp = 0.dp, content: @Composable () -> Unit) {
    Layout(content) { measurables, c ->
        val placeables = measurables.map { it.measure(Constraints()) }
        val max = c.maxWidth.toFloat()
        val o = originX.toPx()
        val o0 = floor(o)
        var x = 0f
        var y = 0f
        val pos = placeables.indices.map { i ->
            val w = widths[i].toPx()
            if (x > 0f && x + w > max + 0.01f) {
                x = 0f
                y += runHeight.toPx() + runSpacing.toPx()
            }
            val abs = o + x
            val p = Triple((floor(abs) - o0).toInt(), Math.round(y), abs - floor(abs))
            x += w + spacing.toPx()
            p
        }
        layout(c.maxWidth, Math.round(y + runHeight.toPx())) {
            placeables.forEachIndexed { i, p -> p.placeWithLayer(pos[i].first, pos[i].second) { translationX = pos[i].third } }
        }
    }
}

/** Card: elevation 0, radius 20, margin 0, surfaceContainerLow (the original's CardTheme). */
@Composable
fun Card(modifier: Modifier = Modifier, color: Color = C.surfaceContainerLow, content: @Composable () -> Unit) {
    Box(modifier.clip(RoundedCornerShape(20.dp)).background(color)) { content() }
}

/** A titled card used on the Stats and detail pages: padding 18, titleMedium, 14 dp gap. */
@Composable
// The Card's Semantics label spans the card (the title, or a merged label); the card's own controls keep their nodes.
fun SectionCard(title: String, modifier: Modifier = Modifier, label: String = title, content: @Composable ColumnScope.() -> Unit) {
    Card(modifier.fillMaxWidth().semantics { contentDescription = label }) {
        Column(Modifier.padding(18.dp)) {
            Txt(title, Role.TitleMedium, C.onSurface)
            Spacer(Modifier.height(14.dp))
            content()
        }
    }
}

/** A big number with a caption. */
@Composable
fun StatTile(value: String, label: String, icon: String, color: Color, modifier: Modifier = Modifier) {
    Card(modifier.label("$value\n$label")) {
        Column(Modifier.fillMaxWidth().padding(14.dp)) {
            Icon(icon, color)
            Spacer(Modifier.height(10.dp))
            Txt(value, Role.HeadlineSmall, C.onSurface, weight = 800)
            Txt(label, Role.BodySmall, C.onSurfaceVariant)
        }
    }
}

/** Curves.easeOutBack and Curves.easeOutCubic of Flutter (packages/flutter/lib/src/animation/curves.dart). */
val EaseOutBack = CubicBezierEasing(0.175f, 0.885f, 0.32f, 1.275f)
val EaseOutCubic = CubicBezierEasing(0.215f, 0.61f, 0.355f, 1f)
val EaseOutCurve = CubicBezierEasing(0f, 0f, 0.58f, 1f) // Curves.easeOut
val EaseCurve = CubicBezierEasing(0.25f, 0.1f, 0.25f, 1f) // Curves.ease
val LegacyDecelerate = CubicBezierEasing(0f, 0f, 0.2f, 1f) // Easing.legacyDecelerate

/**
 * Round check button: 34 dp circle with a 2 dp border inside 6 dp of padding. The original's pop: AnimatedContainer (fill and border)
 * and AnimatedScale (the check, 0 to 1), 220 ms, Curves.easeOutBack. Both start at their end value, so only a change animates.
 */
@Composable
fun CheckCircle(checked: Boolean, color: Color, enabled: Boolean, onTap: () -> Unit) {
    val spec = tween<Color>(220, easing = EaseOutBack)
    val fill by animateColorAsState(if (checked) color else Color.Transparent, spec, label = "fill")
    val border by animateColorAsState(if (checked) color else C.outlineVariant, spec, label = "border")
    val scale by animateFloatAsState(if (checked) 1f else 0f, tween(220, easing = EaseOutBack), label = "check")
    Box(
        Modifier
            .semantics {
                role = SemRole.Checkbox
                toggleableState = ToggleableState(checked)
            }
            .clickable(enabled = enabled, indication = null, interactionSource = null, onClick = onTap)
            .padding(6.dp)
            .size(34.dp)
            .clip(CircleShape)
            .background(fill)
            .border(2.dp, border, CircleShape),
        contentAlignment = Alignment.Center,
    ) {
        if (scale > 0f) Icon("check_rounded", Color.White, Modifier.graphicsLayer { scaleX = scale; scaleY = scale }, size = 20.dp)
    }
}

/** SliverAppBar.large at rest: 152 dp below the status bar, headlineMedium title 16 dp from the left and 28 dp above the bottom. */
@Composable
fun LargeAppBar(top: Dp, title: String) {
    Box(Modifier.fillMaxWidth().height(top + 152.dp).background(C.surface).padding(start = 16.dp, end = 16.dp, bottom = 28.dp)) {
        Txt(title, Role.HeadlineMedium, C.onSurface, Modifier.align(Alignment.BottomStart))
    }
}

/** The small AppBar of a pushed page: 56 dp, back button at x 4, actions at the right edge. */
@Composable
fun TopBar(top: Dp, onBack: () -> Unit, actions: @Composable () -> Unit) {
    Row(Modifier.fillMaxWidth().background(C.surface).padding(top = top).height(56.dp), verticalAlignment = Alignment.CenterVertically) {
        Spacer(Modifier.width(4.dp))
        IconButton("Back", onBack) { Icon("arrow_back", C.onSurface) }
        Spacer(Modifier.weight(1f))
        actions()
    }
}

@Composable
fun IconButton(label: String, onTap: () -> Unit, content: @Composable () -> Unit) {
    Box(Modifier.size(48.dp).label(label).clickable(onClick = onTap), contentAlignment = Alignment.Center) { content() }
}

/**
 * Material elevation 6 shadow of the FAB, fitted to the original's shadow column on the emulator (one gaussian: alpha 0.28, 14.5 px down,
 * sigma 11 px, spread -2 px at 2.625 px per dp; packs/flutter-to-expo, measured-on-emulator.md rule 7).
 */
fun Modifier.fabShadow(radius: Dp): Modifier = drawBehind {
    val sigma = 11f / 2.625f * density
    val spread = -2f / 2.625f * density
    val dy = 14.5f / 2.625f * density
    drawIntoCanvas { canvas ->
        val p = Paint().asFrameworkPaint()
        p.isAntiAlias = true
        p.color = Color.Black.copy(alpha = 0.28f).toArgb()
        // Skia: sigma = 0.57735 x radius + 0.5
        p.maskFilter = BlurMaskFilter(((sigma - 0.5f) / 0.57735f).coerceAtLeast(0.1f), BlurMaskFilter.Blur.NORMAL)
        val r = radius.toPx() + spread
        canvas.nativeCanvas.drawRoundRect(-spread, dy - spread, size.width + spread, size.height + dy + spread, r, r, p)
    }
}

/** FloatingActionButton.extended: 56 dp high, radius 16, 16 dp before the icon, 8 between, 20 after the label, elevation 6. */
@Composable
fun ExtendedFab(icon: String?, label: String, onTap: () -> Unit, modifier: Modifier = Modifier) {
    Row(
        modifier
            .fabShadow(16.dp)
            .clip(RoundedCornerShape(16.dp))
            .background(C.primaryContainer)
            .label(label)
            .clickable(onClick = onTap)
            .height(56.dp)
            .padding(start = 16.dp, end = 20.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) {
            Icon(icon, C.onPrimaryContainer)
            Spacer(Modifier.width(8.dp))
        }
        Txt(label, Role.LabelLarge, C.onPrimaryContainer)
    }
}

data class Destination(val label: String, val icon: String, val selected: String)

/** NavigationBar (Material 3) with the original's theme: 68 dp, surfaceContainer, 64 x 32 indicator pill, label 4 dp below the icon. */
@Composable
fun NavigationBar(items: List<Destination>, index: Int, onSelect: (Int) -> Unit) {
    val content = 32f + 4f + Role.LabelMedium.line
    Row(Modifier.fillMaxWidth().height(68.dp).background(C.surfaceContainer)) {
        items.forEachIndexed { i, item ->
            val sel = i == index
            Column(
                Modifier
                    .weight(1f)
                    .fillMaxHeight()
                    .semantics { selected = sel }
                    .label("${item.label}\nTab ${i + 1} of ${items.size}")
                    .clickable { onSelect(i) }
                    .padding(top = ((68f - content) / 2f).dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Box(
                    Modifier.size(64.dp, 32.dp).clip(RoundedCornerShape(16.dp)).background(if (sel) C.primaryContainer else Color.Transparent),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(if (sel) item.selected else item.icon, if (sel) C.onSecondaryContainer else C.onSurfaceVariant)
                }
                Spacer(Modifier.height(4.dp))
                Txt(item.label, Role.LabelMedium, if (sel) C.onSurface else C.onSurfaceVariant)
            }
        }
    }
}

/**
 * NavigationRail (Material 3 defaults, labelType all; navigation_rail.dart of Flutter 3.50.3): 80 dp wide on surface, inside the safe
 * area, an 8 dp spacer, then each destination 8 dp in from the sides: a 56 x 32 stadium indicator in secondaryContainer behind the
 * 24 dp icon (onSecondaryContainer selected, onSurfaceVariant not), 4 dp, the labelMedium label in onSurface, 12 dp below.
 */
@Composable
fun NavigationRail(items: List<Destination>, index: Int, top: Dp, onSelect: (Int) -> Unit) {
    Column(Modifier.width(80.dp).fillMaxHeight().background(C.surface).padding(top = top + 8.dp)) {
        items.forEachIndexed { i, item ->
            val sel = i == index
            Column(
                Modifier
                    .width(80.dp)
                    .semantics { selected = sel }
                    .label("${item.label}\nTab ${i + 1} of ${items.size}")
                    .clickable { onSelect(i) }
                    .padding(horizontal = 8.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Box(
                    Modifier.size(56.dp, 32.dp).clip(RoundedCornerShape(16.dp)).background(if (sel) C.secondaryContainer else Color.Transparent),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(if (sel) item.selected else item.icon, if (sel) C.onSecondaryContainer else C.onSurfaceVariant)
                }
                Spacer(Modifier.height(4.dp))
                Txt(item.label, Role.LabelMedium, C.onSurface)
                Spacer(Modifier.height(12.dp))
            }
        }
    }
}

/**
 * ProgressRing: a track circle and a round-capped arc from 12 o'clock, stroke 12. The original's TweenAnimationBuilder (600 ms,
 * Curves.easeOutCubic, no begin value) shows the first value at once and animates only a change.
 */
@Composable
fun ProgressRing(target: Double, color: Color, size: Dp, stroke: Dp = 12.dp, child: @Composable () -> Unit) {
    val progress by animateFloatAsState(target.toFloat(), tween(600, easing = EaseOutCubic), label = "ring")
    Box(Modifier.size(size), contentAlignment = Alignment.Center) {
        Canvas(Modifier.size(size)) {
            val s = stroke.toPx()
            val r = (this.size.minDimension - s) / 2f
            val tl = Offset(center.x - r, center.y - r)
            drawCircle(C.surfaceContainerHighest, r, center, style = Stroke(s))
            if (progress > 0) {
                drawArc(color, -90f, 360f * progress.coerceIn(0f, 1f), false, tl, Size(2 * r, 2 * r), style = Stroke(s, cap = StrokeCap.Round))
            }
        }
        child()
    }
}

/** A contribution grid: one column per week, 4 dp gaps, cells with radius 0.28 x cell. */
@Composable
fun Heatmap(weeks: List<List<Double>>, color: Color) {
    BoxWithConstraints(Modifier.fillMaxWidth()) {
        val gap = 4f
        val cell = (maxWidth.value - gap * (weeks.size - 1)) / weeks.size
        Canvas(Modifier.fillMaxWidth().height((cell * 7 + gap * 6).dp)) {
            val c = cell.dp.toPx()
            val g = gap.dp.toPx()
            for (w in weeks.indices) for (d in weeks[w].indices) {
                val v = weeks[w][d]
                if (v < 0) continue
                val fill = if (v == 0.0) C.surfaceContainerHighest else color.copy(alpha = (0.25 + 0.75 * v.coerceIn(0.0, 1.0)).toFloat())
                drawRoundRect(fill, Offset(w * (c + g), d * (c + g)), Size(c, c), CornerRadius(c * 0.28f))
            }
        }
    }
}

/** Seven vertical bars with a count above and a caption below; the box is height + 28 and the content sits at its bottom. */
@Composable
fun MiniBars(values: List<Int>, labels: List<String>, color: Color, maxValue: Int, height: Float = 110f) {
    val top = if (maxValue == 0) 1 else maxValue
    Row(Modifier.fillMaxWidth().height((height + 28).dp), verticalAlignment = Alignment.Bottom) {
        values.forEachIndexed { i, v ->
            BottomOrTop(Modifier.weight(1f).fillMaxHeight()) {
            Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                // AnimatedContainer(500 ms, Curves.easeOutCubic): a new count grows or shrinks the bar
                val barHeight by animateFloatAsState(6 + (height - 6) * v / top, tween(500, easing = EaseOutCubic), label = "bar")
                Txt("$v", Role.LabelSmall, C.onSurface)
                Spacer(Modifier.height(4.dp))
                Box(
                    Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 6.dp)
                        .height(barHeight.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(if (i == values.size - 1) color else color.copy(alpha = 0.35f)),
                )
                Spacer(Modifier.height(6.dp))
                Txt(labels[i], Role.LabelSmall, C.onSurfaceVariant)
            }
            }
        }
    }
}

/**
 * Flutter's Column(mainAxisAlignment: end) in a fixed box: the content sits at the bottom, but when it is taller than the box the leading
 * space is 0 (never negative), so it starts at the top and overflows below (a release build paints the overflow, nothing is squeezed).
 */
@Composable
fun BottomOrTop(modifier: Modifier, content: @Composable () -> Unit) {
    Layout(content, modifier) { measurables, constraints ->
        val p = measurables.first().measure(constraints.copy(minHeight = 0, maxHeight = Constraints.Infinity))
        layout(constraints.maxWidth, constraints.maxHeight) { p.place(0, maxOf(0, constraints.maxHeight - p.height)) }
    }
}
