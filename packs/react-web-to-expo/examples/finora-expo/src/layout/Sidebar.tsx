import { Fragment, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { usePathname, useRouter } from 'expo-router'
import { CircleHelp, LogIn, Wallet } from 'lucide-react-native'
import { APP_NAME, NAV_ITEMS } from '../constants'
import { useFinance } from '../context/FinanceContext'
import { ThemeToggle } from './ThemeToggle'
import { Modal } from '../ui/Modal'
import { Button, Icon } from '../ui/basic'
import { R, TEXT, WHITE, font, relaxed, tight, useColors } from '../theme'

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

/** NavLink's `isActive` (routing.12): `end` for "/" (exact), a prefix match for the others. */
function isActive(pathname: string, path: string): boolean {
  if (path === '/') return pathname === '/'
  return pathname === path || pathname.startsWith(`${path}/`)
}

/**
 * Sidebar.tsx, drawn in the mobile drawer (the desktop sidebar is `hidden lg:block`, tw.09). `flex h-full flex-col`:
 * brand, the nav (flex-1), the footer at the bottom. NavLinks are links (a11y.01) with no state for the active one
 * (a11y.07): only its look (`bg-brand-soft text-brand`).
 */
export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const c = useColors()
  const { settings } = useFinance()
  const pathname = usePathname()
  const router = useRouter()
  const [helpOpen, setHelpOpen] = useState(false)

  const go = (path: string) => {
    onNavigate?.()
    // routing.10/.11: the web pushes a history entry; one screen is mounted at a time (app/_layout.tsx, Slot)
    router.navigate(path as never)
  }

  const initials = getInitials(settings.name)

  return (
    <View style={{ flex: 1 }}>
      {/* Brand: flex h-16 items-center gap-2.5 px-5 */}
      <View style={{ height: 64, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20 }}>
        <View style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: R.lg, backgroundColor: c.brand }}>
          <Icon icon={Wallet} size={18} color={WHITE} />
        </View>
        <Text style={[TEXT.lg, font(600), tight(18), { color: c.ink }]}>{APP_NAME}</Text>
      </View>

      {/* nav: flex-1 space-y-0.5 overflow-y-auto px-3 py-2 */}
      <View style={{ flex: 1, gap: 2, paddingHorizontal: 12, paddingVertical: 8 }}>
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.path)
          const fg = active ? c.brand : c.inkSoft
          return (
            <Pressable
              key={item.path}
              accessibilityRole="link"
              accessibilityLabel={item.label}
              onPress={() => go(item.path)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: R.lg, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: active ? c.brandSoft : 'transparent' }}
            >
              <Icon icon={item.icon} size={18} color={fg} />
              <Text style={[TEXT.sm, font(500), { color: fg }]}>{item.label}</Text>
            </Pressable>
          )
        })}
      </View>

      {/* Footer: border-t border-border p-3 */}
      <View style={{ borderTopWidth: 1, borderTopColor: c.border, padding: 12 }}>
        <View style={{ marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Help"
            onPress={() => setHelpOpen(true)}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: R.lg, paddingHorizontal: 12, paddingVertical: 8 }}
          >
            <Icon icon={CircleHelp} size={18} color={c.inkSoft} />
            <Text style={[TEXT.sm, font(500), { color: c.inkSoft }]}>Help</Text>
          </Pressable>
          <ThemeToggle />
        </View>

        <Pressable
          accessibilityRole="link"
          // a11y.02: the link's name is its text, blocks joined with a space (initials, name, "View settings")
          accessibilityLabel={`${initials} ${settings.name} View settings`}
          onPress={() => go('/settings')}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: R.lg, paddingHorizontal: 8, paddingVertical: 8 }}
        >
          <View style={{ width: 36, height: 36, flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: R.full, backgroundColor: c.brandSoft }}>
            <Text style={[TEXT.sm, font(600), { color: c.brand }]}>{initials}</Text>
          </View>
          <View style={{ minWidth: 0, flex: 1 }}>
            <Text numberOfLines={1} style={[TEXT.sm, font(500), { color: c.ink }]}>
              {settings.name}
            </Text>
            <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>View settings</Text>
          </View>
          <Icon icon={LogIn} size={16} color={c.inkMuted} />
        </Pressable>
      </View>

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="About Finora"
        size="sm"
        footer={
          <Button variant="secondary" onPress={() => setHelpOpen(false)}>
            Got it
          </Button>
        }
      >
        {/* space-y-3 text-sm leading-relaxed text-ink-soft; list-disc pl-5 space-y-1 */}
        <View style={{ gap: 12 }}>
          <Text style={[TEXT.sm, font(400), relaxed(14), { color: c.inkSoft }]}>
            Finora is a personal finance dashboard that keeps your income, expenses, budgets and savings in one place.
          </Text>
          <View style={{ gap: 4, paddingLeft: 20 }}>
            {[
              "All data lives in your browser's local storage.",
              'Nothing is sent to a server — your finances stay private.',
              'Use the search in the header to find any transaction instantly.',
            ].map((line) => (
              <Fragment key={line}>
                <View style={{ flexDirection: 'row' }}>
                  {/* the list-disc marker: the browser draws it as a marker box, not a text of the tree; a dot here */}
                  <View style={{ position: 'absolute', left: -13, top: 9.5, width: 5, height: 5, borderRadius: 3, backgroundColor: c.inkSoft }} />
                  <Text style={[TEXT.sm, font(400), relaxed(14), { flexShrink: 1, color: c.inkSoft }]}>{line}</Text>
                </View>
              </Fragment>
            ))}
          </View>
        </View>
      </Modal>
    </View>
  )
}
