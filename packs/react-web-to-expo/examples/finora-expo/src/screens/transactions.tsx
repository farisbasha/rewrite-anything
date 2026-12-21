import { Pressable, Text, View } from 'react-native'
import { Pencil, RotateCcw, Search, Trash2 } from 'lucide-react-native'
import type { Transaction } from '../types'
import { ALL_CATEGORIES, PAYMENT_METHODS, getCategoryMeta } from '../constants/categories'
import { DEFAULT_FILTERS, type TransactionFiltersState } from '../types/filters'
import { Badge, CategoryIcon, Icon } from '../ui/basic'
import { Input, Select } from '../ui/forms'
import { formatCurrency } from '../utils/currency'
import { formatDate } from '../utils/dates'
import { R, TEXT, alpha, font, useColors } from '../theme'

/**
 * TransactionFilters.tsx: `mb-4 flex flex-col gap-3`; the search (label "Search", a search icon at `pl-9`), From and To
 * in `grid grid-cols-2 gap-3`, the four selects `grid grid-cols-2 gap-3` (md:grid-cols-4 does not apply), then the
 * count line `flex items-center justify-between text-xs text-ink-muted` (text.02: one run with two medium spans).
 * The date fields keep the ISO value as their text (form.04); the selects follow form.13.
 */
export function TransactionFilters({
  filters,
  onChange,
  resultCount,
  totalCount,
}: {
  filters: TransactionFiltersState
  onChange: (patch: Partial<TransactionFiltersState>) => void
  resultCount: number
  totalCount: number
}) {
  const c = useColors()
  const isFiltered =
    filters.query !== '' || filters.from !== '' || filters.to !== '' || filters.category !== '' || filters.type !== '' || filters.paymentMethod !== ''

  const pair = { flexDirection: 'row', gap: 12 } as const
  const half = { flex: 1 } as const

  return (
    <View style={{ marginBottom: 16, gap: 12 }}>
      <View style={{ gap: 12 }}>
        <Input
          label="Search"
          placeholder="Description, category, method, notes…"
          value={filters.query}
          onChangeText={(v) => onChange({ query: v })}
          icon={<Icon icon={Search} size={16} color={c.inkMuted} />}
        />
        <View style={pair}>
          <View style={half}>
            <Input label="From" value={filters.from} onChangeText={(v) => onChange({ from: v })} />
          </View>
          <View style={half}>
            <Input label="To" value={filters.to} onChangeText={(v) => onChange({ to: v })} />
          </View>
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <View style={pair}>
          <View style={half}>
            <Select
              label="Category"
              value={filters.category}
              onChange={(v) => onChange({ category: v })}
              options={[{ value: '', label: 'All categories' }, ...ALL_CATEGORIES.map((x) => ({ value: x.name, label: x.name }))]}
            />
          </View>
          <View style={half}>
            <Select
              label="Type"
              value={filters.type}
              onChange={(v) => onChange({ type: v as TransactionFiltersState['type'] })}
              options={[
                { value: '', label: 'All types' },
                { value: 'income', label: 'Income' },
                { value: 'expense', label: 'Expense' },
              ]}
            />
          </View>
        </View>
        <View style={pair}>
          <View style={half}>
            <Select
              label="Payment Method"
              value={filters.paymentMethod}
              onChange={(v) => onChange({ paymentMethod: v })}
              options={[{ value: '', label: 'All methods' }, ...PAYMENT_METHODS.map((m) => ({ value: m, label: m }))]}
            />
          </View>
          <View style={half}>
            <Select
              label="Sort by"
              value={filters.sort}
              onChange={(v) => onChange({ sort: v as TransactionFiltersState['sort'] })}
              options={[
                { value: 'newest', label: 'Newest first' },
                { value: 'oldest', label: 'Oldest first' },
                { value: 'highest', label: 'Highest amount' },
                { value: 'lowest', label: 'Lowest amount' },
              ]}
            />
          </View>
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={[TEXT.xs, font(400), { flexShrink: 1, color: c.inkMuted }]}>
          Showing <Text style={[font(500), { color: c.inkSoft }]}>{resultCount}</Text> of{' '}
          <Text style={[font(500), { color: c.inkSoft }]}>{totalCount}</Text> transactions
        </Text>
        {isFiltered ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear filters"
            onPress={() => onChange({ ...DEFAULT_FILTERS })}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
          >
            <Icon icon={RotateCcw} size={12} color={c.brand} />
            <Text style={[TEXT.xs, font(500), { color: c.brand }]}>Clear filters</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  )
}

/** The small bordered Edit / Delete buttons of a card: `inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium text-ink-soft`. */
function CardAction({ label, icon, onPress }: { label: string; icon: typeof Pencil; onPress: () => void }) {
  const c = useColors()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: R.lg, borderWidth: 1, borderColor: c.border, paddingHorizontal: 12, paddingVertical: 6 }}
    >
      <Icon icon={icon} size={14} color={c.inkSoft} />
      <Text style={[TEXT.xs, font(500), { color: c.inkSoft }]}>{label}</Text>
    </Pressable>
  )
}

/**
 * TransactionTable.tsx at 384 dp: the desktop table is `hidden md:block` (not in the tree, its sr-only caption
 * neither), the mobile list `space-y-3 md:hidden` of cards `rounded-2xl border bg-surface p-4`. A plain list of Views
 * (no FlatList: rows a virtualised list does not draw are missing from the tree).
 */
export function TransactionList({
  transactions,
  currency,
  highlightId,
  onEdit,
  onDelete,
}: {
  transactions: Transaction[]
  currency: string
  highlightId?: string
  onEdit: (tx: Transaction) => void
  onDelete: (tx: Transaction) => void
}) {
  const c = useColors()
  return (
    <View style={{ gap: 12 }}>
      {transactions.map((tx) => {
        const meta = getCategoryMeta(tx.category)
        const tone = tx.type === 'income' ? 'success' : 'danger'
        return (
          <View
            key={tx.id}
            style={{
              borderRadius: R['2xl'],
              borderWidth: 1,
              // `ring-2 ring-brand/40` on the highlighted card is a box-shadow outside the border: drawn as the border's colour here
              borderColor: tx.id === highlightId ? alpha(c.brand, 0.4) : c.border,
              backgroundColor: c.surface,
              padding: 16,
              elevation: 1,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
              <CategoryIcon category={tx.category} />
              <View style={{ minWidth: 0, flex: 1 }}>
                <Text numberOfLines={1} style={[TEXT.sm, font(500), { color: c.ink }]}>
                  {tx.description}
                </Text>
                <Text style={[TEXT.xs, font(400), { marginTop: 2, color: c.inkMuted }]}>
                  {formatDate(tx.date)} · {tx.paymentMethod}
                </Text>
                <View style={{ marginTop: 8, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                  <Badge tone={tone} icon={meta.icon}>
                    {tx.type === 'income' ? 'Income' : 'Expense'}
                  </Badge>
                  <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>{tx.category}</Text>
                </View>
              </View>
              <Text style={[TEXT.sm, font(600), { flexShrink: 0, color: tx.type === 'income' ? c.success : c.danger }]}>
                {tx.type === 'income' ? '+' : '-'}
                {formatCurrency(tx.amount, currency)}
              </Text>
            </View>
            <View style={{ marginTop: 12, flexDirection: 'row', justifyContent: 'flex-end', gap: 8, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 12 }}>
              <CardAction label="Edit" icon={Pencil} onPress={() => onEdit(tx)} />
              <CardAction label="Delete" icon={Trash2} onPress={() => onDelete(tx)} />
            </View>
          </View>
        )
      })}
    </View>
  )
}
