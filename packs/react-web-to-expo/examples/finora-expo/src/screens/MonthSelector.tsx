import { useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { HostInstance } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Portal } from '../ui/Portal'
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react-native'
import { currentMonthKey, formatMonthLabel, shiftMonth } from '../utils/dates'
import { Icon } from '../ui/basic'
import { R, TEXT, font, useColors } from '../theme'

/**
 * MonthSelector.tsx: `flex items-center gap-1` of three buttons, h-9. The arrows are 36 x 36 with a border; their
 * `disabled` is a state (a11y.09) and `disabled:opacity-40`. The month button is `inline-flex h-9 items-center gap-2
 * rounded-lg border bg-surface px-3 text-sm font-medium text-ink`, named by its aria-label, `aria-expanded` as a state.
 * The open list (`absolute left-0 top-full z-30 mt-2 max-h-64 w-52`) closes on a press outside, as the web's
 * mousedown handler does. It is drawn in the root overlay host under the button (a child outside its parent's box
 * gets no touches on Android).
 */
export function MonthSelector({ value, onChange }: { value: string; onChange: (monthKey: string) => void }) {
  const c = useColors()
  const [open, setOpen] = useState(false)
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null)
  const rowRef = useRef<HostInstance>(null)
  const insets = useSafeAreaInsets()
  const currentMonth = currentMonthKey()

  const months = useMemo(() => {
    const list: string[] = []
    for (let offset = 11; offset >= 0; offset--) list.push(shiftMonth(currentMonth, -offset))
    return list
  }, [currentMonth])

  const canGoNext = value < currentMonth
  const canGoBack = value > shiftMonth(currentMonth, -11)
  const arrow = { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: R.lg, borderWidth: 1, borderColor: c.border } as const

  return (
    <View style={{ position: 'relative' }}>
      <View ref={rowRef} collapsable={false} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          accessibilityState={canGoBack ? undefined : { disabled: true }}
          disabled={!canGoBack}
          onPress={() => canGoBack && onChange(shiftMonth(value, -1))}
          style={[arrow, !canGoBack && { opacity: 0.4 }]}
        >
          <Icon icon={ChevronLeft} size={16} color={c.inkSoft} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Selected month: ${formatMonthLabel(value)}. Change month.`}
          accessibilityState={{ expanded: open }}
          onPress={() =>
            rowRef.current?.measureInWindow((x, y, _w, h) => {
              setAnchor({ x, y: y - insets.top + h + 8 })
              setOpen((o) => !o)
            })
          }
          style={{ height: 36, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: R.lg, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, paddingHorizontal: 12 }}
        >
          <Icon icon={Calendar} size={16} color={c.inkMuted} />
          <Text numberOfLines={1} style={[TEXT.sm, font(500), { color: c.ink }]}>
            {formatMonthLabel(value)}
          </Text>
          <Icon icon={ChevronDown} size={14} color={c.inkMuted} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next month"
          accessibilityState={canGoNext ? undefined : { disabled: true }}
          disabled={!canGoNext}
          onPress={() => canGoNext && onChange(shiftMonth(value, 1))}
          style={[arrow, !canGoNext && { opacity: 0.4 }]}
        >
          <Icon icon={ChevronRight} size={16} color={c.inkSoft} />
        </Pressable>
      </View>

      {open && anchor ? (
        <Portal z={30}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessible={false} />
        <View
          style={[styles.list, { left: anchor.x, top: anchor.y, borderColor: c.border, backgroundColor: c.surface }]}
        >
          {months.map((month) => {
            const selected = month === value
            return (
              <Pressable
                key={month}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  onChange(month)
                  setOpen(false)
                }}
                style={{ borderRadius: R.lg, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: selected ? c.brandSoft : 'transparent' }}
              >
                <Text style={[TEXT.sm, font(selected ? 500 : 400), { color: selected ? c.brand : c.inkSoft }]}>{formatMonthLabel(month)}</Text>
              </Pressable>
            )
          })}
        </View>
        </Portal>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  // w-52 rounded-xl border p-1.5; max-h-64 (256) scrolls on the web, the rows are drawn in full here
  list: { position: 'absolute', width: 208, borderRadius: R.xl, borderWidth: 1, padding: 6, elevation: 8 },
})
