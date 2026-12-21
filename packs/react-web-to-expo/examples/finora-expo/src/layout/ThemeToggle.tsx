import { Pressable } from 'react-native'
import { Moon, Sun } from 'lucide-react-native'
import { useFinance } from '../context/FinanceContext'
import type { ThemePreference } from '../types'
import { Icon } from '../ui/basic'
import { R, useColors, useIsDark } from '../theme'

/**
 * ThemeToggle.tsx: `inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-ink-soft`,
 * icon h-4. The resolved theme (system first) comes from ColorsProvider, which reads the phone's scheme as the web
 * reads `prefers-color-scheme`.
 */
export function ThemeToggle() {
  const c = useColors()
  const { updateSettings } = useFinance()
  const resolvedDark = useIsDark()
  const next: ThemePreference = resolvedDark ? 'light' : 'dark'

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Switch to ${next} mode`}
      onPress={() => updateSettings({ theme: next })}
      style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: R.lg, borderWidth: 1, borderColor: c.border }}
    >
      <Icon icon={resolvedDark ? Sun : Moon} size={16} color={c.inkSoft} />
    </Pressable>
  )
}
