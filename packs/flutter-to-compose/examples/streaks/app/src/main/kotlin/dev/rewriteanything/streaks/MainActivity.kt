package dev.rewriteanything.streaks

import android.graphics.Color as AColor
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.core.view.WindowCompat

/** Proof build (build.sh sets -PrwaProof): the capture-mode differences listed in MAPPING.md. */
val RWA_PROOF: Boolean = BuildConfig.RWA_PROOF

class MainActivity : ComponentActivity() {
    private val store = HabitStore()
    private val nav = Nav()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Like a Flutter activity on Android 14 and older: drawn under a transparent status bar (icons follow the theme), while the bottom
        // navigation strip stays black and outside the app (packs/flutter-to-expo, measured-on-emulator.md rule 1).
        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.statusBarColor = AColor.TRANSPARENT
        window.navigationBarColor = AColor.BLACK
        // `rwa prove` passes the route as an extra (`--es RwaRoute /habit/h1`); a deep link (streakscompose://habit/h1) works too.
        val route = intent.getStringExtra("RwaRoute") ?: intent.data?.toString()
        if (savedInstanceState == null && route != null) nav.open(route)
        setContent {
            // MaterialApp(themeMode: ThemeMode.system): light or dark from the system, status bar icons to match
            C.dark = isSystemInDarkTheme()
            SideEffect { WindowCompat.getInsetsController(window, window.decorView).isAppearanceLightStatusBars = !C.dark }
            val top = WindowInsets.statusBars.asPaddingValues().calculateTopPadding()
            val bottom = WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding()
            BackHandler(nav.sheet || nav.habit != null || nav.confirmDelete) {
                when {
                    nav.confirmDelete -> nav.confirmDelete = false
                    nav.sheet -> nav.sheet = false
                    else -> nav.habit = null
                }
            }
            Column(Modifier.fillMaxSize().background(Color.Black)) {
                Box(Modifier.weight(1f)) { App(store, nav, top) }
                Box(Modifier.fillMaxWidth().height(bottom))
            }
        }
    }
}
