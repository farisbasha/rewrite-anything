import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Slot, usePathname } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter'
import { X } from 'lucide-react-native'
import { FinanceProvider } from '../src/context/FinanceProvider'
import { useFinance } from '../src/context/FinanceContext'
import { ToastProvider } from '../src/ui/Toast'
import { PortalHost } from '../src/ui/Portal'
import { Header } from '../src/layout/Header'
import { Sidebar } from '../src/layout/Sidebar'
import { Icon } from '../src/ui/basic'
import { reseed } from '../src/determinism'
import { ColorsProvider, R, SCRIM, useColors, useIsDark } from '../src/theme'

// docs/rn-tree.md: the in-app tree source, in dev and gate builds only (Metro folds __DEV__ away in a release bundle)
const RwaTree = __DEV__ && process.env.EXPO_PUBLIC_RWA_TREE === '1' ? require('../src/rwa-rn-tree') : null

/**
 * App.tsx + AppShell.tsx. HashRouter's routes are files in app/ (routing.01); AppShell is this layout around the
 * current route (routing.12). One route is mounted at a time (`Slot`), as react-router renders one `<Outlet/>`.
 */
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold })
  const root = (
    <SafeAreaProvider>
      <FinanceProvider>
        {(ready) => (ready && (fontsLoaded || fontError) ? <Themed /> : null)}
      </FinanceProvider>
    </SafeAreaProvider>
  )
  return RwaTree ? <RwaTree.RwaTreeRoot endpoint={process.env.EXPO_PUBLIC_RWA_TREE_ENDPOINT}>{root}</RwaTree.RwaTreeRoot> : root
}

function Themed() {
  const { settings } = useFinance()
  return (
    <ColorsProvider theme={settings.theme}>
      <AppShell />
    </ColorsProvider>
  )
}

function AppShell() {
  const c = useColors()
  const dark = useIsDark()
  const insets = useSafeAreaInsets()
  const pathname = usePathname()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  // Close the mobile drawer whenever the route changes; determinism.02: restart the seeded sequence at every navigation.
  useEffect(() => {
    setMobileNavOpen(false)
    reseed()
  }, [pathname])

  return (
    // pre-port.08: the app draws under the status bar; the web page starts below it. The navigation bar likewise.
    <View style={{ flex: 1, backgroundColor: c.canvas, paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        <ToastProvider>
          <PortalHost>
            {/* AppShell.tsx renders the drawer first, only while it is open (a11y.10: out of the tree when closed) */}
            {mobileNavOpen ? <MobileDrawer onClose={() => setMobileNavOpen(false)} /> : null}
            <Header onOpenMobileNav={() => setMobileNavOpen(true)} />
            <View style={{ flex: 1 }}>
              <Slot />
            </View>
          </PortalHost>
        </ToastProvider>
      </View>
    </View>
  )
}

/**
 * The mobile drawer: `fixed inset-0 z-50` (stack.09: over the app area), the scrim `bg-black/45` that closes it, the
 * panel `absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-surface shadow-pop` (w-72 = 288; 85vw = 326 at
 * 384 dp, so 288), the close button `absolute right-3 top-4 rounded-lg p-1.5` (18 icon: 30 x 30) before the sidebar.
 */
function MobileDrawer({ onClose }: { onClose: () => void }) {
  const c = useColors()
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 50 }]}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: SCRIM }]} onPress={onClose} aria-hidden importantForAccessibility="no" accessible={false} />
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 288, backgroundColor: c.surface, elevation: 16 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close navigation menu"
          onPress={onClose}
          style={{ position: 'absolute', right: 12, top: 16, padding: 6, borderRadius: R.lg, zIndex: 1 }}
        >
          <Icon icon={X} size={18} color={c.inkMuted} />
        </Pressable>
        <Sidebar onNavigate={onClose} />
      </View>
    </View>
  )
}

