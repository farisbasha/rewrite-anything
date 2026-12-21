import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Menu } from 'lucide-react-native'
import { useFinance } from '../context/FinanceContext'
import { GlobalSearch } from './GlobalSearch'
import { ThemeToggle } from './ThemeToggle'
import { getInitials } from './Sidebar'
import { Icon } from '../ui/basic'
import { R, TEXT, alpha, font, useColors } from '../theme'

/**
 * Header.tsx: `sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-canvas/85 px-4`, outside the
 * page's ScrollView (stack.08, stack.10): 64 high with its bottom border (border-box), every item centred by the row.
 * The page title `h2` is `hidden md:block`: not drawn at 384 dp (tw.09). `backdrop-blur-md` has no tested mapping in
 * this pack (SKILL.md): the translucent canvas is kept (tw.06), the blur is not drawn (PORT-LOG.md).
 */
export function Header({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  const c = useColors()
  const { settings } = useFinance()
  const router = useRouter()

  return (
    <View
      style={{
        height: 64,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderBottomWidth: 1,
        borderBottomColor: c.border,
        backgroundColor: alpha(c.canvas, 0.85),
        paddingHorizontal: 16,
        zIndex: 30,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open navigation menu"
        onPress={onOpenMobileNav}
        style={{ width: 36, height: 36, flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: R.lg, borderWidth: 1, borderColor: c.border }}
      >
        <Icon icon={Menu} size={18} color={c.inkSoft} />
      </Pressable>

      {/* flex flex-1 justify-end gap-2 */}
      <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
        <GlobalSearch />
      </View>

      <View style={{ flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <ThemeToggle />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open profile settings"
          onPress={() => router.navigate('/settings')}
          style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: R.full, backgroundColor: c.brandSoft }}
        >
          <Text style={[TEXT.sm, font(600), { color: c.brand }]}>{getInitials(settings.name)}</Text>
        </Pressable>
      </View>
    </View>
  )
}
