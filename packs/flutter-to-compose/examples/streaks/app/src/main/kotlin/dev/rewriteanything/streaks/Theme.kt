package dev.rewriteanything.streaks

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.text.PlatformTextStyle
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.TextStyle
import kotlin.math.roundToInt
import androidx.compose.ui.unit.IntOffset
import androidx.compose.foundation.layout.offset
import androidx.compose.ui.text.style.TextMotion
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * Material 3 colour roles of the original: ColorScheme.fromSeed(seedColor: 0xFFF59E0B), light and dark (MaterialApp themeMode:
 * ThemeMode.system, lib/main.dart). The values are the tonal-spot scheme Flutter computes (the same tables as
 * examples/streaks-expo/src/theme.ts: material-color-utilities SchemeTonalSpot; the light table is checked against pixels of the running
 * original there, the dark one is not). [dark] follows the system setting (MainActivity) and every role is read through it, so a
 * change of the system theme recomposes the app.
 */
object C {
    var dark by mutableStateOf(false)
    private fun pick(light: Long, dark: Long) = Color(if (this.dark) dark else light)
    val primary get() = pick(0xFF825513, 0xFFF8BB71)
    val onPrimary get() = pick(0xFFFFFFFF, 0xFF472A00)
    val primaryContainer get() = pick(0xFFFFDDB8, 0xFF653E00)
    val onPrimaryContainer get() = pick(0xFF653E00, 0xFFFFDDB8)
    val secondaryContainer get() = pick(0xFFFCDDBD, 0xFF57432B)
    val onSecondaryContainer get() = pick(0xFF57432B, 0xFFFCDDBD)
    val surface get() = pick(0xFFFFF8F4, 0xFF18120C)
    val onSurface get() = pick(0xFF211A13, 0xFFEEE0D4)
    val onSurfaceVariant get() = pick(0xFF504539, 0xFFD4C4B5)
    val outline get() = pick(0xFF827568, 0xFF9C8E80)
    val outlineVariant get() = pick(0xFFD4C4B5, 0xFF504539)
    val surfaceContainerLow get() = pick(0xFFFFF1E5, 0xFF211A13)
    val surfaceContainer get() = pick(0xFFF9ECE0, 0xFF251E17)
    val surfaceContainerHigh get() = pick(0xFFF3E6DA, 0xFF302921)
    val surfaceContainerHighest get() = pick(0xFFEEE0D4, 0xFF3B332B)
    // the error palette of the tonal-spot scheme: tone 40 light, tone 80 dark
    val error get() = pick(0xFFBA1A1A, 0xFFFFB4AB)
    // A selected ChoiceChip's avatar circle and glyph: chip.dart's selection scrim 0x60191919 alpha-blended over secondaryContainer
    // (circle) and over onSecondaryContainer (glyph). Light matches what was measured on the emulator; dark is the same blend over the
    // dark roles, which swaps the two values.
    val chipAvatar get() = pick(0xFFA7937F, 0xFF403324)
    val chipAvatarIcon get() = pick(0xFF403324, 0xFFA7937F)
}

/** AppTheme.palette of the original. */
val palette = listOf(Color(0xFFF59E0B), Color(0xFFEF4444), Color(0xFF10B981), Color(0xFF3B82F6), Color(0xFF8B5CF6), Color(0xFFEC4899))

/** A Material 3 text style of Typography.englishLike2021 (packages/flutter/lib/src/material/typography.dart, Flutter 3.50.3). */
enum class Role(val size: Float, val weight: Int, val spacing: Float, val height: Float) {
    HeadlineMedium(28f, 400, 0f, 1.29f),
    HeadlineSmall(24f, 400, 0f, 1.33f),
    TitleLarge(22f, 400, 0f, 1.27f),
    TitleMedium(16f, 500, 0.15f, 1.5f),
    TitleSmall(14f, 500, 0.1f, 1.43f),
    LabelLarge(14f, 500, 0.1f, 1.43f),
    LabelMedium(12f, 500, 0.5f, 1.33f),
    LabelSmall(11f, 500, 0.5f, 1.45f),
    BodyLarge(16f, 400, 0.5f, 1.5f),
    BodyMedium(14f, 400, 0.25f, 1.43f),
    BodySmall(12f, 400, 0.4f, 1.33f);

    /** Flutter's line: size x height, the extra leading split evenly above and below (leadingDistribution: even). */
    val line: Float get() = size * height

    /**
     * Where Compose's centred line box puts the glyphs against Flutter's, in dp, **calibrated** on the pixel_6 emulator (API 34,
     * 2.625 px/dp) from the glyph tops of the same text on both sides (branch runs 51530238660 and 51552627640): Compose rounds the line height
     * and the leading split to whole pixels, Flutter keeps them fractional. 0 where no difference was measured.
     */
    val glyphShift: Float get() = when (this) {
        HeadlineMedium -> 3f / 2.625f
        TitleMedium -> -2f / 2.625f
        LabelMedium -> 2f / 2.625f
        BodyLarge -> -2f / 2.625f // the name field's hint (run 51552627640)
        else -> 0f
    }
}

@OptIn(ExperimentalTextApi::class)
fun textStyle(role: Role, color: Color, weight: Int? = null): TextStyle = TextStyle(
    color = color,
    fontSize = role.size.sp,
    fontWeight = FontWeight(weight ?: role.weight),
    letterSpacing = role.spacing.sp,
    lineHeight = role.line.sp,
    lineHeightStyle = LineHeightStyle(LineHeightStyle.Alignment.Center, LineHeightStyle.Trim.None),
    platformStyle = PlatformTextStyle(includeFontPadding = false),
    // Flutter's Skia places glyphs at fractional advances without hinting; Compose's default (TextMotion.Static) rounds each
    // advance to whole pixels, so a long line drifted 2 to 3 px. Animated is linear, subpixel-positioned text.
    textMotion = TextMotion.Animated,
)

/**
 * A Flutter Text. [strike] is TextDecoration.lineThrough in the theme's decoration colour (onSurface, not the text colour): drawn as
 * Roboto's strikeout, 0.25 em above the baseline and 0.0488 em thick, centred on that line (packs/flutter-to-expo, measured-on-emulator.md).
 */
@Composable
fun Txt(
    text: String,
    role: Role,
    color: Color,
    modifier: Modifier = Modifier,
    weight: Int? = null,
    strike: Color? = null,
    maxLines: Int = Int.MAX_VALUE,
) {
    var layout by remember { mutableStateOf<TextLayoutResult?>(null) }
    val m = if (strike == null) modifier else modifier.drawWithContent {
        drawContent()
        val l = layout ?: return@drawWithContent
        val em = role.size.sp.toPx()
        val y = l.getLineBaseline(0) - 0.25f * em
        val t = 0.0488f * em
        drawRect(strike, Offset(0f, y - t / 2), Size(l.getLineRight(0) - l.getLineLeft(0), t))
    }
    val shift = role.glyphShift
    BasicText(
        text,
        if (shift == 0f) m else m.offset { IntOffset(0, (shift * density).roundToInt()) },
        style = textStyle(role, color, weight),
        maxLines = maxLines,
        overflow = if (maxLines == Int.MAX_VALUE) TextOverflow.Clip else TextOverflow.Ellipsis,
        onTextLayout = { layout = it },
    )
}

private val parsed = HashMap<String, List<androidx.compose.ui.graphics.Path>>()

/** Flutter's Icon: the glyph drawn in a [size] square (24 dp by default). */
@Composable
fun Icon(name: String, color: Color, modifier: Modifier = Modifier, size: Dp = 24.dp) {
    val paths = parsed.getOrPut(name) { iconPaths.getValue(name).map { PathParser().parsePathString(it).toPath() } }
    Canvas(modifier.size(size)) {
        scale(this.size.width / 24f, pivot = Offset.Zero) { for (p in paths) drawPath(p, color) }
    }
}
