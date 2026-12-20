package dev.rewriteanything.minimaltodo_flutter

import android.content.Context
import android.graphics.Paint
import android.graphics.Typeface
import android.os.Build
import android.os.Bundle
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.text.TextUtils
import android.view.WindowManager
import android.view.inputmethod.InputMethodManager
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import kotlin.math.ceil

/**
 * The Flutter port's only Android code. It answers FACTS, never pixels (examples/minimal-todo-flutter/PREREG.md, "What the port may
 * and may not do"):
 *  - `filesDir`, `prefs*`: where the original keeps its to-dos and which SharedPreferences files it reads, so the same seed serves
 *    both apps (Flutter's shared_preferences plugin would use its own file, `FlutterSharedPreferences`, with `flutter.` keys);
 *  - `imeForceShow`, `imeHide`, `softInput`: the original's keyboard calls (toggleSoftInput SHOW_FORCED, hideSoftInputFromWindow) and
 *    the window mode the system picks for each of its activities;
 *  - `layoutText`, `measureRun`: numbers from Android's text layout for the original's fonts and sizes (line boxes, baselines,
 *    line breaks, the x of every character). Flutter draws every glyph itself at those positions.
 * The window is laid out like the original's: below an opaque status bar in colorPrimaryDark, never edge to edge.
 * The route comes from `am start --es RwaRoute /edit?id=...` (the proof harness).
 */
class MainActivity : FlutterActivity() {
    // the proof's launch argument, or minimaltodoflutter://<screen>?id= (the port opened alone for its launch check, LAUNCH.md)
    override fun getInitialRoute(): String? = intent.getStringExtra("RwaRoute")
        ?: intent.data?.let { "/" + (it.host ?: "") + (it.query?.let { q -> "?$q" } ?: "") }
        ?: "/"

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        applyWindow()
    }

    // FlutterActivity re-applies its own system UI flags (layout under the status bar) when it resumes: put the original's back after it
    override fun onPostResume() {
        super.onPostResume()
        applyWindow()
    }

    @Suppress("DEPRECATION")
    private fun applyWindow() {
        if (Build.VERSION.SDK_INT >= 30) window.setDecorFitsSystemWindows(true)
        window.decorView.systemUiVisibility = 0
        window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS)
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS)
        // colorPrimaryDark of CustomStyle (colors.xml primary_dark), as AppCompat sets it on API 21+; the navigation bar stays black
        window.statusBarColor = 0xFF303F9F.toInt()
        window.navigationBarColor = 0xFF000000.toInt()
    }

    private val typefaces = HashMap<String, Typeface>()

    /** regular, medium (sans-serif-medium), bold (Typeface.DEFAULT_BOLD), or asset:<path> (a font file of the Flutter assets). */
    private fun typeface(name: String): Typeface = typefaces.getOrPut(name) {
        when {
            name == "medium" -> Typeface.create("sans-serif-medium", Typeface.NORMAL)
            name == "bold" -> Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            name.startsWith("asset:") -> Typeface.createFromAsset(assets, "flutter_assets/" + name.removePrefix("asset:"))
            else -> Typeface.DEFAULT
        }
    }

    /** A TextView's paint: TextPaint(ANTI_ALIAS_FLAG) only (no subpixel, no linear text), size in px as given. */
    private fun paint(size: Float, tf: String, fakeBold: Boolean) = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
        typeface = typeface(tf)
        textSize = size
        isFakeBoldText = fakeBold
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "dev.rewriteanything/minimaltodo").setMethodCallHandler { call, result ->
            fun prefs() = getSharedPreferences(call.argument<String>("file") ?: "", Context.MODE_PRIVATE)
            when (call.method) {
                "filesDir" -> result.success(filesDir.absolutePath)
                // where the Flutter view is on the screen and the display's width: Android's shadow light is at its top centre
                "viewOrigin" -> {
                    val loc = IntArray(2)
                    val v = window.decorView.findViewById<android.view.View>(android.R.id.content)
                    v.getLocationOnScreen(loc)
                    result.success(listOf(loc[0].toDouble(), loc[1].toDouble(), resources.displayMetrics.widthPixels.toDouble()))
                }
                // px per dp, as resources read it (DisplayMetrics.density): known before Flutter's first frame
                "density" -> result.success(resources.displayMetrics.density.toDouble())
                "packageName" -> result.success(packageName)
                "prefsGetString" -> result.success(prefs().getString(call.argument("key"), call.argument<String>("default")))
                "prefsPutString" -> { prefs().edit().putString(call.argument("key"), call.argument<String>("value")).apply(); result.success(null) }
                "prefsGetBool" -> result.success(prefs().getBoolean(call.argument("key"), call.argument<Boolean>("default") ?: false))
                "prefsPutBool" -> { prefs().edit().putBoolean(call.argument("key"), call.argument<Boolean>("value") ?: false).apply(); result.success(null) }
                "is24Hour" -> result.success(android.text.format.DateFormat.is24HourFormat(this))
                "imeForceShow" -> {
                    // the original's toggleSoftInput(SHOW_FORCED, HIDE_IMPLICIT_ONLY): a forced show, so the keyboard (with a hardware
                    // keyboard: only its bar) appears and resizes the window. Flutter's own request (showSoftInput(view, 0)) is
                    // implicit, which the keyboard ignores when a hardware keyboard is attached. The toggle is made once Flutter's
                    // request has settled, and only when no keyboard is shown, so it never closes one.
                    val imm = getSystemService(INPUT_METHOD_SERVICE) as InputMethodManager
                    val decor = window.decorView
                    fun imeShown() = decor.rootWindowInsets?.isVisible(android.view.WindowInsets.Type.ime()) == true
                    // a toggle from a window without input focus is dropped: wait for the window's focus first (a cold start)
                    fun toggleIfHidden() = decor.postDelayed({
                        val before = imeShown()
                        if (!before) {
                            @Suppress("DEPRECATION")
                            imm.toggleSoftInput(InputMethodManager.SHOW_FORCED, InputMethodManager.HIDE_IMPLICIT_ONLY)
                        }
                        android.util.Log.i("flutter", "RWA imeForceShow: shown before $before")
                    }, 250)
                    android.util.Log.i("flutter", "RWA imeForceShow called: window focus ${decor.hasWindowFocus()}, ime ${imeShown()}")
                    if (decor.hasWindowFocus()) toggleIfHidden()
                    else decor.viewTreeObserver.addOnWindowFocusChangeListener(object : android.view.ViewTreeObserver.OnWindowFocusChangeListener {
                        override fun onWindowFocusChanged(hasFocus: Boolean) {
                            if (!hasFocus) return
                            decor.viewTreeObserver.removeOnWindowFocusChangeListener(this)
                            toggleIfHidden()
                        }
                    })
                    result.success(null)
                }
                "imeState" -> {
                    val ins = window.decorView.rootWindowInsets
                    val s = "RWA ime visible=${ins?.isVisible(android.view.WindowInsets.Type.ime())} bottom=${ins?.getInsets(android.view.WindowInsets.Type.ime())?.bottom} " +
                        "focus=${window.decorView.hasWindowFocus()} served=${window.decorView.findFocus()?.javaClass?.simpleName} " +
                        "decorH=${window.decorView.height} contentH=${findViewById<android.view.View>(android.R.id.content).height} note=${call.argument<String>("note")}"
                    android.util.Log.i("flutter", s)
                    result.success(s)
                }
                "imeHide" -> {
                    android.util.Log.i("flutter", "RWA imeHide")
                    (getSystemService(INPUT_METHOD_SERVICE) as InputMethodManager).hideSoftInputFromWindow(window.decorView.windowToken, 0)
                    result.success(null)
                }
                "softInput" -> {
                    window.setSoftInputMode(
                        if (call.argument<String>("mode") == "resize") WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE
                        else WindowManager.LayoutParams.SOFT_INPUT_ADJUST_PAN,
                    )
                    result.success(null)
                }
                "fontMetrics" -> {
                    val p = paint((call.argument<Double>("size") ?: 14.0).toFloat(), call.argument<String>("typeface") ?: "regular", false)
                    val fm = p.fontMetricsInt
                    val f = p.fontMetrics
                    result.success(listOf(fm.top, fm.ascent, fm.descent, fm.bottom, f.top.toDouble(), f.ascent.toDouble(), f.descent.toDouble(), f.bottom.toDouble()))
                }
                "underline" -> {
                    // a URLSpan's underline (TextLine.drawStroke): its offset below the baseline and its thickness, px
                    val p = paint((call.argument<Double>("size") ?: 14.0).toFloat(), call.argument<String>("typeface") ?: "regular", false)
                    result.success(listOf(p.underlinePosition.toDouble(), p.underlineThickness.toDouble()))
                }
                "measureRun" -> {
                    // Canvas.drawText of a library view: the hinted advance of every character and the run's measureText width
                    val text = call.argument<String>("text") ?: ""
                    val p = paint((call.argument<Double>("size") ?: 14.0).toFloat(), call.argument<String>("typeface") ?: "regular",
                        call.argument<Boolean>("fakeBold") ?: false)
                    val w = FloatArray(text.length)
                    p.getTextWidths(text, w)
                    result.success(mapOf("width" to p.measureText(text).toDouble(), "advances" to w.map { it.toDouble() }))
                }
                "layoutText" -> result.success(layoutText(call))
                else -> result.notImplemented()
            }
        }
    }

    /**
     * The layout a TextView makes (TextView.makeSingleLayout): StaticLayout with the TextView's settings, the width it would get, line
     * spacing (0, 1), includePad, break strategy HIGH_QUALITY, no hyphenation, no fallback line spacing (the original targets SDK 23).
     * Returns the box and, per line, its top, bottom, baseline and every character with its x (getPrimaryHorizontal), the ellipsis
     * already in the text (StaticLayout lays an ellipsized line out from its Ellipsizer).
     */
    private fun layoutText(call: io.flutter.plugin.common.MethodCall): Map<String, Any> {
        val text = call.argument<String>("text") ?: ""
        val p = paint((call.argument<Double>("size") ?: 14.0).toFloat(), call.argument<String>("typeface") ?: "regular",
            call.argument<Boolean>("fakeBold") ?: false)
        val maxWidth = call.argument<Int>("width") ?: -1
        val exact = call.argument<Boolean>("exact") ?: false
        val maxLines = call.argument<Int>("maxLines") ?: Int.MAX_VALUE
        val ellipsize = call.argument<Boolean>("ellipsize") ?: false
        val includePad = call.argument<Boolean>("includePad") ?: true
        val align = when (call.argument<String>("align")) {
            "center" -> Layout.Alignment.ALIGN_CENTER
            "end" -> Layout.Alignment.ALIGN_OPPOSITE
            else -> Layout.Alignment.ALIGN_NORMAL
        }
        val desired = ceil(Layout.getDesiredWidth(text, p).toDouble()).toInt()
        val lw = (if (maxWidth < 0) desired else if (exact) maxWidth else minOf(desired, maxWidth)).coerceAtLeast(0)
        val b = StaticLayout.Builder.obtain(text, 0, text.length, p, lw)
            .setAlignment(align)
            .setLineSpacing(0f, 1f)
            .setIncludePad(includePad)
            .setBreakStrategy(Layout.BREAK_STRATEGY_HIGH_QUALITY)
            .setHyphenationFrequency(Layout.HYPHENATION_FREQUENCY_NONE)
            .setUseLineSpacingFromFallbacks(false)
        if (maxLines != Int.MAX_VALUE) {
            b.setMaxLines(maxLines)
            if (ellipsize) b.setEllipsize(TextUtils.TruncateAt.END)
        }
        val l = b.build()
        val shown = l.text
        val lines = ArrayList<Map<String, Any>>()
        for (i in 0 until l.lineCount) {
            val s = l.getLineStart(i)
            val e = l.getLineEnd(i)
            val chars = ArrayList<String>()
            val xs = ArrayList<Double>()
            for (k in s until e) {
                val c = shown[k]
                if (c == '\n' || c == '\uFEFF') continue
                if (Character.isLowSurrogate(c)) continue
                val str = if (Character.isHighSurrogate(c) && k + 1 < e) "$c${shown[k + 1]}" else c.toString()
                chars.add(str)
                xs.add(l.getPrimaryHorizontal(k).toDouble())
            }
            lines.add(mapOf("top" to l.getLineTop(i), "bottom" to l.getLineBottom(i), "baseline" to l.getLineBaseline(i), "chars" to chars, "x" to xs,
                "end" to l.getLineRight(i).toDouble()))
        }
        val fm = p.fontMetricsInt
        return mapOf("width" to lw, "desired" to desired, "height" to l.height, "lines" to lines,
            "lineHeight" to (fm.descent - fm.ascent), "endX" to l.getPrimaryHorizontal(text.length).toDouble(),
            "underline" to listOf(p.underlinePosition.toDouble(), p.underlineThickness.toDouble()))
    }
}
