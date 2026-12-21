import { useMemo, useState, type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import {
  ArrowDownRight,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  ArrowUpRight,
  ChartPie,
  PiggyBank,
  ReceiptText,
  Target,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native'
import type { Transaction } from '../types'
import { useFinance } from '../context/FinanceContext'
import { getCategoryMeta } from '../constants/categories'
import { Card, CardTitle, CategoryIcon, EmptyState, IconChip, ProgressBar, TextLink } from '../ui/basic'
import { AreaChart, Donut } from '../ui/charts'
import { formatCurrency } from '../utils/currency'
import {
  addDays,
  currentMonthKey,
  formatDate,
  formatDateParts,
  formatShortDate,
  monthKeyOf,
  parseISODate,
  shiftMonth,
  todayISO,
  toISODate,
} from '../utils/dates'
import { filterByMonth, getCategoryTotals, getExpenses, getIncome, getPercentChange, getSavingsRate, type SeriesPoint } from '../utils/transactions'
import { getBudgetUsage } from '../utils/budgets'
import { R, TEXT, font, tight, useColors, type Palette } from '../theme'

type Tone = 'brand' | 'success' | 'danger' | 'info' | 'warning'

function toneOf(t: Tone, c: Palette): { bg: string; fg: string } {
  return {
    brand: { bg: c.brandSoft, fg: c.brand },
    success: { bg: c.successSoft, fg: c.success },
    danger: { bg: c.dangerSoft, fg: c.danger },
    info: { bg: c.infoSoft, fg: c.info },
    warning: { bg: c.warningSoft, fg: c.warning },
  }[t]
}

/**
 * StatCard.tsx: Card `flex flex-col gap-3`; the label row `items-start justify-between gap-2` (label text-sm
 * font-medium text-ink-muted, a 36 dp icon chip); the value `text-2xl font-semibold tracking-tight`; the delta line
 * `mt-1.5 flex items-center gap-1 text-xs`: an inline-flex run (arrow icon, then "35.6%" as one text: `{x}` and `%` are
 * adjacent text nodes, text.12) and the muted label, two items in a row (text.03).
 */
export function StatCard({
  label,
  value,
  icon,
  tone = 'brand',
  delta,
  deltaLabel = 'vs last month',
  deltaPositiveIsGood = true,
  footer,
}: {
  label: string
  value: string
  icon: LucideIcon
  tone?: Tone
  delta?: number | null
  deltaLabel?: string
  deltaPositiveIsGood?: boolean
  footer?: ReactNode
}) {
  const c = useColors()
  const hasDelta = delta !== null && delta !== undefined && Number.isFinite(delta)
  const positive = hasDelta ? (delta as number) >= 0 : false
  const deltaGood = hasDelta ? (deltaPositiveIsGood ? positive : !positive) : false
  const t = toneOf(tone, c)
  const deltaColor = deltaGood ? c.success : c.danger
  const Arrow = positive ? ArrowUpRight : ArrowDownRight

  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <Text style={[TEXT.sm, font(500), { color: c.inkMuted }]}>{label}</Text>
        <IconChip icon={icon} bg={t.bg} fg={t.fg} />
      </View>
      <View>
        <Text style={[TEXT['2xl'], font(600), tight(24), { color: c.ink }]}>{value}</Text>
        {hasDelta ? (
          <View style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
              <View aria-hidden importantForAccessibility="no-hide-descendants">
                <Arrow size={14} color={deltaColor} strokeWidth={2} />
              </View>
              <Text style={[TEXT.xs, font(500), { color: deltaColor }]}>{Math.abs(delta as number).toFixed(1)}%</Text>
            </View>
            <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>{deltaLabel}</Text>
          </View>
        ) : null}
        {footer}
      </View>
    </Card>
  )
}

/** SummaryCards.tsx: `grid grid-cols-1 gap-4` (sm:/xl: columns do not apply at 384 dp). */
export function SummaryCards({ monthKey }: { monthKey: string }) {
  const c = useColors()
  const { transactions, settings } = useFinance()
  const currency = settings.currency

  const monthTx = filterByMonth(transactions, monthKey)
  const prevMonthTx = filterByMonth(transactions, shiftMonth(monthKey, -1))

  const income = getIncome(monthTx)
  const expenses = getExpenses(monthTx)
  const balance = income - expenses
  const savingsRate = getSavingsRate(monthTx)

  const prevIncome = getIncome(prevMonthTx)
  const prevExpenses = getExpenses(prevMonthTx)
  const prevBalance = prevIncome - prevExpenses

  const hasPrevData = prevMonthTx.length > 0
  const hasData = monthTx.length > 0

  return (
    <View style={{ gap: 16 }}>
      <StatCard
        label="Total Balance"
        value={formatCurrency(balance, currency)}
        icon={Wallet}
        tone={balance >= 0 ? 'brand' : 'danger'}
        delta={hasData && hasPrevData ? getPercentChange(balance, prevBalance) : null}
        deltaLabel="vs last month"
      />
      <StatCard
        label="Income"
        value={formatCurrency(income, currency)}
        icon={ArrowDownToLine}
        tone="success"
        delta={hasData && hasPrevData ? getPercentChange(income, prevIncome) : null}
        deltaLabel="vs last month"
      />
      <StatCard
        label="Expenses"
        value={formatCurrency(expenses, currency)}
        icon={ArrowUpFromLine}
        tone="danger"
        delta={hasData && hasPrevData ? getPercentChange(expenses, prevExpenses) : null}
        deltaLabel="vs last month"
        deltaPositiveIsGood={false}
      />
      <StatCard
        label="Savings"
        value={formatCurrency(balance, currency)}
        icon={PiggyBank}
        tone="info"
        footer={
          hasData && income > 0 ? (
            // text.02: `<p>` with a `<span>` run inside: one Text with a nested Text
            <Text style={[TEXT.xs, font(400), { marginTop: 6, color: c.inkMuted }]}>
              <Text style={[font(500), { color: c.info }]}>{savingsRate.toFixed(1)}%</Text> savings rate
            </Text>
          ) : (
            <Text style={[TEXT.xs, font(400), { marginTop: 6, color: c.inkMuted }]}>No income recorded this month</Text>
          )
        }
      />
    </View>
  )
}

type Range = 'week' | 'month' | 'year'

const RANGE_OPTIONS: { value: Range; label: string }[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
]

function buildDailySeries(transactions: Transaction[], startISO: string, endISO: string, labelFn: (iso: string) => string): SeriesPoint[] {
  const byDate = new Map<string, { income: number; expenses: number }>()
  for (const t of transactions) {
    const bucket = byDate.get(t.date) ?? { income: 0, expenses: 0 }
    if (t.type === 'income') bucket.income += t.amount
    else bucket.expenses += t.amount
    byDate.set(t.date, bucket)
  }
  const points: SeriesPoint[] = []
  const cursor = new Date(parseISODate(startISO))
  const end = parseISODate(endISO)
  while (cursor <= end) {
    const iso = toISODate(cursor)
    const bucket = byDate.get(iso) ?? { income: 0, expenses: 0 }
    points.push({ key: iso, label: labelFn(iso), income: bucket.income, expenses: bucket.expenses })
    cursor.setDate(cursor.getDate() + 1)
  }
  return points
}

/**
 * SpendingChart.tsx. The header is `mb-4 flex flex-wrap items-center justify-between gap-3` (stack.03: it wraps by
 * the widths of the title block and the range group). The range group `inline-flex rounded-lg border bg-surface-2
 * p-0.5`, its buttons `rounded-md px-3 py-1.5 text-xs font-medium` with `aria-pressed` (a11y.08: selected, set whether
 * pressed or not). The chart `h-64` (sm:h-72 does not apply).
 */
export function SpendingChart({ monthKey }: { monthKey: string }) {
  const c = useColors()
  const { transactions, settings } = useFinance()
  const [range, setRange] = useState<Range>('month')

  const data = useMemo<SeriesPoint[]>(() => {
    const today = todayISO()
    if (range === 'year') {
      const keys: string[] = []
      for (let offset = 11; offset >= 0; offset--) keys.push(shiftMonth(currentMonthKey(), -offset))
      return keys.map((key) => {
        const inMonth = transactions.filter((t) => monthKeyOf(t.date) === key)
        return {
          key,
          label: formatDateParts(parseISODate(`${key}-01`), { month: 'short' }),
          income: getIncome(inMonth),
          expenses: getExpenses(inMonth),
        }
      })
    }
    const start = range === 'week' ? addDays(today, -6) : `${monthKey}-01`
    const lastDay =
      range === 'week'
        ? today
        : toISODate(new Date(parseISODate(`${monthKey}-01`).getFullYear(), parseISODate(`${monthKey}-01`).getMonth() + 1, 0))
    const labelFn =
      range === 'week'
        ? (iso: string) => formatDateParts(parseISODate(iso), { weekday: 'short' })
        : (iso: string) => formatDateParts(parseISODate(iso), { day: 'numeric' })
    return buildDailySeries(transactions, start, lastDay, labelFn)
  }, [transactions, range, monthKey])

  return (
    <Card>
      <View style={{ marginBottom: 16, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <CardTitle title="Spending Overview" subtitle="Income and expenses over time" />
        <View
          style={{ flexDirection: 'row', borderRadius: R.lg, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface2, padding: 2 }}
        >
          {RANGE_OPTIONS.map((option) => {
            const on = range === option.value
            return (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityLabel={option.label}
                accessibilityState={{ selected: on }}
                onPress={() => setRange(option.value)}
                style={[{ borderRadius: R.md, paddingHorizontal: 12, paddingVertical: 6 }, on && { backgroundColor: c.surface, elevation: 1 }]}
              >
                <Text style={[TEXT.xs, font(500), { color: on ? c.ink : c.inkMuted }]}>{option.label}</Text>
              </Pressable>
            )
          })}
        </View>
      </View>
      <AreaChart
        data={data as unknown as Array<{ label: string } & Record<string, number | string>>}
        height={256}
        series={[
          { key: 'income', color: '#10b981', topOpacity: 0.25 },
          { key: 'expenses', color: '#ef4444', topOpacity: 0.22 },
        ]}
        minTickGap={range === 'month' ? 28 : 20}
        formatY={(v) => formatCurrency(v, settings.currency, { compact: true })}
      />
    </Card>
  )
}

/**
 * ExpenseBreakdown.tsx: the title block (mb-4), then `flex flex-1 flex-col items-center gap-6`: the donut box `h-48
 * w-48` (innerRadius 60, outerRadius 80, paddingAngle 2, centre label), the list `w-full space-y-2.5` of rows
 * `flex items-center gap-3` (dot 10, name flex-1 text-sm ink-soft, percent text-xs muted, amount w-20 text-right
 * text-sm font-medium).
 */
export function ExpenseBreakdown({ monthKey }: { monthKey: string }) {
  const c = useColors()
  const { transactions, settings } = useFinance()

  const categories = useMemo(() => {
    const monthTx = filterByMonth(transactions, monthKey)
    const totals = getCategoryTotals(monthTx, 'expense')
    const total = totals.reduce((s, x) => s + x.amount, 0)
    return {
      total,
      items: totals.map((x) => ({
        name: x.name,
        value: x.amount,
        percent: total > 0 ? (x.amount / total) * 100 : 0,
        color: getCategoryMeta(x.name).color,
      })),
    }
  }, [transactions, monthKey])

  if (categories.items.length === 0) {
    return (
      <Card>
        <Text accessibilityRole="header" style={[TEXT.base, font(600), { marginBottom: 4, color: c.ink }]}>
          Expense Breakdown
        </Text>
        <Text style={[TEXT.sm, font(400), { marginBottom: 16, color: c.inkMuted }]}>Spending by category</Text>
        <EmptyState icon={ChartPie} title="No expenses this month" description="Add a transaction to see how your spending is distributed." />
      </Card>
    )
  }

  return (
    <Card>
      <View style={{ marginBottom: 16 }}>
        <CardTitle title="Expense Breakdown" subtitle="Spending by category" />
      </View>
      <View style={{ alignItems: 'center', gap: 24 }}>
        <View style={{ width: 192, height: 192 }}>
          <Donut
            items={categories.items}
            size={192}
            inner={60}
            outer={80}
            center={{ label: 'Total spent', value: formatCurrency(categories.total, settings.currency, { compact: true }) }}
          />
        </View>
        <View style={{ alignSelf: 'stretch', gap: 10 }}>
          {categories.items.map((item) => (
            <View key={item.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View aria-hidden style={{ width: 10, height: 10, borderRadius: R.full, backgroundColor: item.color }} />
              <Text numberOfLines={1} style={[TEXT.sm, font(400), { minWidth: 0, flex: 1, color: c.inkSoft }]}>
                {item.name}
              </Text>
              <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>{item.percent.toFixed(1)}%</Text>
              <Text style={[TEXT.sm, font(500), { width: 80, textAlign: 'right', color: c.ink }]}>{formatCurrency(item.value, settings.currency)}</Text>
            </View>
          ))}
        </View>
      </View>
    </Card>
  )
}

/** BudgetOverview.tsx: the four fullest budgets of the month, each a row (icon, name, "spent / limit") and a bar with its percent. */
export function BudgetOverview({ monthKey }: { monthKey: string }) {
  const c = useColors()
  const router = useRouter()
  const { budgets, transactions, settings } = useFinance()

  const activeBudgets = budgets
    .filter((b) => b.month === monthKey)
    .map((b) => ({ budget: b, usage: getBudgetUsage(b, transactions) }))
    .sort((a, b) => b.usage.percent - a.usage.percent)
    .slice(0, 4)

  return (
    <Card>
      <View style={{ marginBottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text accessibilityRole="header" style={[TEXT.base, font(600), { color: c.ink }]}>
          Budget Overview
        </Text>
        <TextLink label="View all" arrow={ArrowRight} onPress={() => router.navigate('/budgets')} />
      </View>
      {activeBudgets.length === 0 ? (
        <EmptyState icon={PiggyBank} title="No budgets set" description="Create a budget to keep your spending on track." />
      ) : (
        <View style={{ gap: 16 }}>
          {activeBudgets.map(({ budget, usage }) => (
            <View key={budget.id}>
              <View style={{ marginBottom: 6, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <CategoryIcon category={budget.category} size="sm" />
                <Text numberOfLines={1} style={[TEXT.sm, font(500), { flex: 1, color: c.ink }]}>
                  {budget.category}
                </Text>
                <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>
                  {formatCurrency(usage.spent, settings.currency)} / {formatCurrency(budget.limit, settings.currency)}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <ProgressBar value={usage.percent} status={usage.status} style={{ flex: 1 }} label={`${budget.category} budget usage`} />
                <Text style={[TEXT.xs, font(500), { width: 40, flexShrink: 0, textAlign: 'right', color: c.inkSoft }]}>{usage.percent.toFixed(0)}%</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </Card>
  )
}

/** SavingsGoalWidget.tsx: the goal closest to completion. */
export function SavingsGoalWidget() {
  const c = useColors()
  const router = useRouter()
  const { goals, settings } = useFinance()

  const goal = goals.length > 0 ? [...goals].sort((a, b) => b.current / b.target - a.current / a.target)[0] : null

  if (!goal) {
    return (
      <Card>
        <Text accessibilityRole="header" style={[TEXT.base, font(600), { marginBottom: 4, color: c.ink }]}>
          Savings Goal
        </Text>
        <Text style={[TEXT.sm, font(400), { marginBottom: 16, color: c.inkMuted }]}>Track progress toward your goals</Text>
        <EmptyState icon={Target} title="No goals yet" description="Set a savings goal to watch your progress grow." />
      </Card>
    )
  }

  const percent = goal.target > 0 ? Math.min(100, (goal.current / goal.target) * 100) : 0
  const remaining = Math.max(0, goal.target - goal.current)

  return (
    <Card>
      <View style={{ marginBottom: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Text accessibilityRole="header" style={[TEXT.base, font(600), { color: c.ink }]}>
          Savings Goal
        </Text>
        <TextLink label="Manage" onPress={() => router.navigate('/budgets')} />
      </View>
      <Text style={[TEXT.sm, font(400), { marginBottom: 16, color: c.inkMuted }]}>Track progress toward your goals</Text>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconChip icon={Target} bg={c.brandSoft} fg={c.brand} size={40} iconSize={20} />
        <View style={{ minWidth: 0, flex: 1 }}>
          <Text numberOfLines={1} style={[TEXT.sm, font(500), { color: c.ink }]}>
            {goal.name}
          </Text>
          <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>
            {formatCurrency(goal.current, settings.currency)} of {formatCurrency(goal.target, settings.currency)}
          </Text>
        </View>
        <Text style={[TEXT.lg, font(600), { flexShrink: 0, color: c.brand }]}>{percent.toFixed(0)}%</Text>
      </View>

      <ProgressBar value={percent} status="ok" style={{ marginTop: 12 }} label={`${goal.name} progress`} />

      <Text style={[TEXT.xs, font(400), { marginTop: 12, color: c.inkMuted }]}>
        {remaining > 0 ? `${formatCurrency(remaining, settings.currency)} remaining` : 'Goal reached — well done!'}
        {goal.targetDate && ` · target ${formatDate(goal.targetDate)}`}
      </Text>
    </Card>
  )
}

/** RecentTransactions.tsx: the five latest, `divide-y`, rows `flex items-center gap-3 py-2.5 first:pt-0 last:pb-0`. */
export function RecentTransactions() {
  const c = useColors()
  const router = useRouter()
  const { transactions, settings } = useFinance()

  const recent = [...transactions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)).slice(0, 5)

  return (
    <Card>
      <View style={{ marginBottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text accessibilityRole="header" style={[TEXT.base, font(600), { color: c.ink }]}>
          Recent Transactions
        </Text>
        <TextLink label="View all" arrow={ArrowRight} onPress={() => router.navigate('/transactions')} />
      </View>
      {recent.length === 0 ? (
        <EmptyState icon={ReceiptText} title="No transactions yet" description="Add your first transaction to see it here." />
      ) : (
        <View>
          {recent.map((tx, i) => (
            <View
              key={tx.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                paddingTop: i === 0 ? 0 : 10,
                paddingBottom: i === recent.length - 1 ? 0 : 10,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: c.border,
              }}
            >
              <CategoryIcon category={tx.category} />
              <View style={{ minWidth: 0, flex: 1 }}>
                <Text numberOfLines={1} style={[TEXT.sm, font(500), { color: c.ink }]}>
                  {tx.description}
                </Text>
                <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>
                  {formatShortDate(tx.date)} · {tx.category}
                </Text>
              </View>
              <Text style={[TEXT.sm, font(600), { flexShrink: 0, color: tx.type === 'income' ? c.success : c.danger }]}>
                {tx.type === 'income' ? '+' : '-'}
                {formatCurrency(tx.amount, settings.currency)}
              </Text>
            </View>
          ))}
        </View>
      )}
    </Card>
  )
}
