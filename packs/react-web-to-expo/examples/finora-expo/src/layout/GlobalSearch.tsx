import { useCallback, useMemo, useRef, useState } from 'react'
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import type { HostInstance } from 'react-native'
import { useEffect } from 'react'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { CalendarDays, CornerDownLeft, Search, Wallet2 } from 'lucide-react-native'
import { useFinance } from '../context/FinanceContext'
import { formatCurrency } from '../utils/currency'
import { formatShortDate } from '../utils/dates'
import { CategoryIcon, Icon } from '../ui/basic'
import { Portal } from '../ui/Portal'
import { R, TEXT, alpha, font, useColors } from '../theme'

function matches(tx: { description: string; category: string; paymentMethod: string; notes?: string }, query: string): boolean {
  const q = query.toLowerCase()
  return (
    tx.description.toLowerCase().includes(q) ||
    tx.category.toLowerCase().includes(q) ||
    tx.paymentMethod.toLowerCase().includes(q) ||
    (tx.notes ?? '').toLowerCase().includes(q)
  )
}

/**
 * GlobalSearch.tsx. The button: `flex h-9.5 w-full items-center gap-2 rounded-lg border bg-surface px-3 text-sm
 * text-ink-muted`, named "Search transactions", `aria-expanded` (a11y.09: expanded, true or false). The `kbd` is
 * `hidden sm:inline-block` (tw.09). The keyboard shortcuts (Ctrl K, "/", arrows, Enter, Escape) have no phone
 * counterpart; Android's back button closes the panel as Escape does. The panel (`absolute inset-x-0 top-full mt-2`)
 * is drawn in the root overlay host under the button, because a child outside its parent's box gets no touches on
 * Android.
 */
export function GlobalSearch() {
  const c = useColors()
  const { transactions, settings } = useFinance()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [anchor, setAnchor] = useState<{ x: number; y: number; w: number } | null>(null)
  const buttonRef = useRef<HostInstance>(null)

  const results = useMemo(() => {
    const q = query.trim()
    if (!q) return []
    return transactions
      .filter((t) => matches(t, q))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 8)
  }, [transactions, query])

  useEffect(() => {
    if (!open) return
    setSelectedIndex(0)
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpen(false)
      return true
    })
    return () => sub.remove()
  }, [open])

  const openTransaction = useCallback(
    (id: string) => {
      setOpen(false)
      setQuery('')
      router.navigate({ pathname: '/transactions', params: { highlight: id } })
    },
    [router],
  )

  const openPanel = () => {
    buttonRef.current?.measureInWindow((x, y, w, h) => {
      setAnchor({ x, y: y - insets.top + h + 8, w })
      setOpen(true)
    })
  }

  return (
    <View style={{ position: 'relative', width: '100%' }}>
      <Pressable
        ref={buttonRef}
        accessibilityRole="button"
        accessibilityLabel="Search transactions"
        accessibilityState={{ expanded: open }}
        onPress={openPanel}
        style={{ height: 38, width: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: R.lg, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, paddingHorizontal: 12 }}
      >
        <Icon icon={Search} size={16} color={c.inkMuted} />
        <Text numberOfLines={1} style={[TEXT.sm, font(400), { flex: 1, color: c.inkMuted }]}>
          {open ? '' : 'Search transactions…'}
        </Text>
      </Pressable>

      {open && anchor ? (
        <Portal z={40}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessible={false} />
          <View style={{ position: 'absolute', top: anchor.y, left: anchor.x, width: anchor.w, zIndex: 40 }}>
            <View style={{ overflow: 'hidden', borderRadius: R.xl, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, elevation: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderBottomColor: c.border, paddingHorizontal: 12 }}>
                <Icon icon={Search} size={16} color={c.inkMuted} />
                <TextInput
                  autoFocus
                  accessibilityLabel="Search transactions"
                  accessibilityState={{ expanded: true }}
                  value={query}
                  onChangeText={(v) => {
                    setQuery(v)
                    setSelectedIndex(0)
                  }}
                  onSubmitEditing={() => {
                    const target = results[selectedIndex]
                    if (target) openTransaction(target.id)
                  }}
                  placeholder="Description, category, method, notes…"
                  placeholderTextColor={c.inkMuted}
                  style={[TEXT.sm, font(400), { height: 44, flex: 1, color: c.ink, paddingVertical: 0, includeFontPadding: false }]}
                />
                <Pressable accessibilityRole="button" accessibilityLabel="Close search" onPress={() => setOpen(false)}>
                  <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>Esc</Text>
                </Pressable>
              </View>

              {/* max-h-80 overflow-y-auto p-1.5 */}
              <ScrollView style={{ maxHeight: 320 }} contentContainerStyle={{ padding: 6 }} keyboardShouldPersistTaps="handled">
                {query.trim() === '' ? (
                  <Text style={[TEXT.sm, font(400), { paddingHorizontal: 12, paddingVertical: 24, textAlign: 'center', color: c.inkMuted }]}>
                    Type to search across your transactions.
                  </Text>
                ) : results.length === 0 ? (
                  <Text style={[TEXT.sm, font(400), { paddingHorizontal: 12, paddingVertical: 24, textAlign: 'center', color: c.inkMuted }]}>
                    No transactions match {'\u201c'}
                    {query}
                    {'\u201d'}.
                  </Text>
                ) : (
                  results.map((tx, index) => (
                    <Pressable
                      key={tx.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: index === selectedIndex }}
                      onPress={() => openTransaction(tx.id)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: R.lg, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: index === selectedIndex ? c.brandSoft : 'transparent' }}
                    >
                      <CategoryIcon category={tx.category} size="sm" />
                      <View style={{ minWidth: 0, flex: 1 }}>
                        <Text numberOfLines={1} style={[TEXT.sm, font(500), { color: c.ink }]}>
                          {tx.description}
                        </Text>
                        <View style={{ marginTop: 2, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Icon icon={CalendarDays} size={12} color={c.inkMuted} />
                          <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>
                            {formatShortDate(tx.date)} · {tx.category}
                          </Text>
                        </View>
                      </View>
                      <Text style={[TEXT.sm, font(500), { flexShrink: 0, color: tx.type === 'income' ? c.success : c.danger }]}>
                        {tx.type === 'income' ? '+' : '-'}
                        {formatCurrency(tx.amount, settings.currency)}
                      </Text>
                    </Pressable>
                  ))
                )}
              </ScrollView>

              {/* footer: flex items-center gap-3 border-t bg-surface-2/60 px-3 py-1.5 text-[11px] text-ink-muted */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: alpha(c.surface2, 0.6), paddingHorizontal: 12, paddingVertical: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Icon icon={CornerDownLeft} size={12} color={c.inkMuted} />
                  <Text style={[{ fontSize: 11, lineHeight: 16.5 }, font(400), { color: c.inkMuted }]}>Open</Text>
                </View>
                <Text style={[{ fontSize: 11, lineHeight: 16.5 }, font(400), { color: c.inkMuted }]}>↑ ↓ Navigate</Text>
                <View style={{ marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Icon icon={Wallet2} size={12} color={c.inkMuted} />
                  <Text style={[{ fontSize: 11, lineHeight: 16.5 }, font(400), { color: c.inkMuted }]}>{results.length} results</Text>
                </View>
              </View>
            </View>
          </View>
        </Portal>
      ) : null}
    </View>
  )
}
