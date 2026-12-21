import { useMemo, type ReactNode } from 'react'
import { Text, View } from 'react-native'
import { ArrowDownToLine, ArrowUpFromLine, ChartPie, HeartPulse, Percent, PiggyBank, Trophy, Wallet, type LucideIcon } from 'lucide-react-native'
import { useFinance } from '../src/context/FinanceContext'
import { getCategoryMeta } from '../src/constants/categories'
import { Card, CardTitle, CategoryIcon, Icon, IconChip, PageHeader, ProgressBar } from '../src/ui/basic'
import { BarChart, Donut } from '../src/ui/charts'
import { Page } from '../src/ui/Page'
import { formatCurrency } from '../src/utils/currency'
import { currentMonthKey, formatDateParts, shiftMonth } from '../src/utils/dates'
import { filterByMonth, getCategoryTotals, getExpenses, getIncome, getMonthTotals, getSavingsRate, type MonthTotals } from '../src/utils/transactions'
import { getFinancialHealthScore, getHealthBreakdown, getHealthLabel } from '../src/utils/analytics'
import { R, TEXT, font, relaxed, tight, useColors } from '../src/theme'

/** A card head of the analytics cards: `mb-4 flex items-center gap-2`, the 36 dp chip, the title block. */
function CardHead({ icon, bg, fg, title, subtitle }: { icon: LucideIcon; bg: string; fg: string; title: string; subtitle: string }) {
  return (
    <View style={{ marginBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <IconChip icon={icon} bg={bg} fg={fg} />
      <CardTitle title={title} subtitle={subtitle} />
    </View>
  )
}

/** HealthScoreCard.tsx */
function HealthScoreCard() {
  const c = useColors()
  const { transactions, budgets } = useFinance()
  const factors = getFinancialHealthScore(transactions, budgets)
  const breakdown = getHealthBreakdown(factors)
  const label = getHealthLabel(factors.score)
  const tone = factors.score >= 60 ? { bg: c.successSoft, fg: c.success } : factors.score >= 40 ? { bg: c.warningSoft, fg: c.warning } : { bg: c.dangerSoft, fg: c.danger }

  return (
    <Card>
      <CardHead icon={HeartPulse} bg={c.brandSoft} fg={c.brand} title="Financial Health" subtitle="Score based on this month's activity" />
      {/* flex items-end gap-3: the score text-5xl, the badge mb-1.5 */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
        <Text style={[TEXT['5xl'], font(600), tight(48), { color: c.ink }]}>{factors.score}</Text>
        <View style={{ marginBottom: 6, borderRadius: R.md, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: tone.bg }}>
          <Text style={[TEXT.xs, font(500), { color: tone.fg }]}>{label}</Text>
        </View>
      </View>
      <View style={{ marginTop: 20, gap: 12 }}>
        {breakdown.map((factor) => (
          <View key={factor.label}>
            <View style={{ marginBottom: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={[TEXT.xs, font(400), { color: c.inkSoft }]}>{factor.label}</Text>
              <Text style={[TEXT.xs, font(500), { color: c.ink }]}>{factor.score}</Text>
            </View>
            <ProgressBar value={factor.score} status="ok" label={factor.label} />
          </View>
        ))}
      </View>
      <Text style={[TEXT.xs, font(400), relaxed(12), { marginTop: 16, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 12, color: c.inkMuted }]}>
        Your financial health score is an estimate for informational purposes only. It is not professional financial advice.
      </Text>
    </Card>
  )
}

/** SavingsRateCard.tsx */
function SavingsRateCard() {
  const c = useColors()
  const { transactions, settings } = useFinance()
  const monthTx = filterByMonth(transactions, currentMonthKey())
  const income = getIncome(monthTx)
  const expenses = getExpenses(monthTx)
  const rate = getSavingsRate(monthTx)
  const savings = income - expenses
  const target = settings.monthlyIncomeTarget
  const targetProgress = target > 0 ? Math.min(100, (income / target) * 100) : 0

  return (
    <Card>
      <CardHead icon={Percent} bg={c.infoSoft} fg={c.info} title="Savings Rate" subtitle="This month" />
      <Text style={[TEXT['4xl'], font(600), tight(36), { color: c.ink }]}>{income > 0 ? `${rate.toFixed(1)}%` : '—'}</Text>
      <Text style={[TEXT.sm, font(400), { marginTop: 4, color: c.inkMuted }]}>You saved {formatCurrency(savings, settings.currency)} this month.</Text>
      <View style={{ marginTop: 20, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 16 }}>
        <View style={{ marginBottom: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* inline-flex: the icon and the text are two items (text.14) */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icon icon={Wallet} size={14} color={c.inkSoft} />
            <Text style={[TEXT.xs, font(400), { color: c.inkSoft }]}>Monthly income target</Text>
          </View>
          <Text style={[TEXT.xs, font(500), { color: c.ink }]}>
            {formatCurrency(income, settings.currency)} / {formatCurrency(target, settings.currency)}
          </Text>
        </View>
        <ProgressBar value={targetProgress} status="ok" label="Monthly income target progress" />
      </View>
    </Card>
  )
}

/** CategorySpending.tsx: the donut `h-40 w-40` (innerRadius 50, outerRadius 70), then up to six rows with a thin bar. */
function CategorySpending() {
  const c = useColors()
  const { transactions, settings } = useFinance()
  const items = useMemo(() => {
    const monthTx = filterByMonth(transactions, currentMonthKey())
    const totals = getCategoryTotals(monthTx, 'expense')
    const total = totals.reduce((s, x) => s + x.amount, 0)
    return totals.map((x) => ({ name: x.name, value: x.amount, percent: total > 0 ? (x.amount / total) * 100 : 0, color: getCategoryMeta(x.name).color }))
  }, [transactions])

  return (
    <Card>
      <CardHead icon={ChartPie} bg={c.surface2} fg={c.inkMuted} title="Category Spending" subtitle="This month, ranked by amount" />
      {items.length === 0 ? (
        <Text style={[TEXT.sm, font(400), { paddingVertical: 40, textAlign: 'center', color: c.inkMuted }]}>No expenses recorded this month.</Text>
      ) : (
        <View style={{ alignItems: 'center', gap: 24 }}>
          <View style={{ width: 160, height: 160 }}>
            <Donut items={items} size={160} inner={50} outer={70} />
          </View>
          <View style={{ alignSelf: 'stretch', gap: 12 }}>
            {items.slice(0, 6).map((item) => (
              <View key={item.name}>
                <View style={{ marginBottom: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View style={{ minWidth: 0, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View aria-hidden style={{ width: 10, height: 10, flexShrink: 0, borderRadius: R.full, backgroundColor: item.color }} />
                    <Text numberOfLines={1} style={[TEXT.sm, font(400), { flexShrink: 1, color: c.inkSoft }]}>
                      {item.name}
                    </Text>
                  </View>
                  <Text style={[TEXT.sm, font(400), { marginLeft: 12, flexShrink: 0, color: c.ink }]}>{formatCurrency(item.value, settings.currency)}</Text>
                </View>
                <View style={{ height: 6, overflow: 'hidden', borderRadius: R.full, backgroundColor: c.surface3 }}>
                  <View style={{ height: '100%', width: `${item.percent}%`, borderRadius: R.full, backgroundColor: item.color }} />
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
    </Card>
  )
}

type Key = 'income' | 'expenses' | 'balance'

/** TrendChart.tsx: the last 12 months as bars, the chart `h-56`. */
function TrendChart({ title, subtitle, dataKey, color, negativeColor, icon }: { title: string; subtitle: string; dataKey: Key; color: string; negativeColor?: string; icon: LucideIcon }) {
  const c = useColors()
  const { transactions, settings } = useFinance()
  const data = useMemo<MonthTotals[]>(() => {
    const keys: string[] = []
    for (let offset = 11; offset >= 0; offset--) keys.push(shiftMonth(currentMonthKey(), -offset))
    return keys.map((key) => getMonthTotals(transactions, key))
  }, [transactions])

  return (
    <Card>
      <CardHead icon={icon} bg={c.surface2} fg={c.inkMuted} title={title} subtitle={subtitle} />
      <BarChart
        data={data.map((p) => ({ key: p.key, value: p[dataKey] }))}
        height={224}
        color={color}
        negativeColor={negativeColor}
        formatY={(v) => formatCurrency(v, settings.currency, { compact: true })}
        // the original: Intl en-IN { month: 'short' } of `new Date(`${key}-01`)` (determinism.07)
        formatX={(key) => formatDateParts(new Date(`${key}-01`), { month: 'short' })}
      />
    </Card>
  )
}

/** TopCategories.tsx: up to five rows, a rank chip (h-7 w-7 rounded-full text-xs font-semibold), the icon, name and amount, the share. */
function TopCategories() {
  const c = useColors()
  const { transactions, settings } = useFinance()
  const items = (() => {
    const monthTx = filterByMonth(transactions, currentMonthKey())
    const totals = getCategoryTotals(monthTx, 'expense')
    const total = totals.reduce((s, x) => s + x.amount, 0)
    return totals.slice(0, 5).map((x) => ({ ...x, percent: total > 0 ? (x.amount / total) * 100 : 0 }))
  })()

  return (
    <Card>
      <CardHead icon={Trophy} bg={c.warningSoft} fg={c.warning} title="Top Spending Categories" subtitle="Where you spent the most this month" />
      {items.length === 0 ? (
        <Text style={[TEXT.sm, font(400), { paddingVertical: 40, textAlign: 'center', color: c.inkMuted }]}>No expenses recorded this month.</Text>
      ) : (
        <View style={{ gap: 12 }}>
          {items.map((item, index) => {
            const chip = index === 0 ? { bg: c.warningSoft, fg: c.warning } : index === 1 ? { bg: c.surface2, fg: c.inkSoft } : { bg: c.surface3, fg: c.inkMuted }
            return (
              <View key={item.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 28, height: 28, flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: R.full, backgroundColor: chip.bg }}>
                  <Text style={[TEXT.xs, font(600), { color: chip.fg }]}>{index + 1}</Text>
                </View>
                <CategoryIcon category={item.name} size="sm" />
                <View style={{ minWidth: 0, flex: 1 }}>
                  {/* flex items-baseline justify-between gap-3 */}
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
                    <Text numberOfLines={1} style={[TEXT.sm, font(500), { flexShrink: 1, color: c.ink }]}>
                      {item.name}
                    </Text>
                    <Text style={[TEXT.sm, font(600), { flexShrink: 0, color: c.ink }]}>{formatCurrency(item.amount, settings.currency)}</Text>
                  </View>
                  <Text style={[TEXT.xs, font(400), { marginTop: 4, color: c.inkMuted }]}>{item.percent.toFixed(1)}% of monthly spending</Text>
                </View>
              </View>
            )
          })}
        </View>
      )}
    </Card>
  )
}

function Stack({ children }: { children: ReactNode }) {
  return <View style={{ gap: 24 }}>{children}</View>
}

/** Analytics.tsx (route "/analytics"): `space-y-6`, one column at 384 dp (xl:grid-cols-3 does not apply). */
export default function Analytics() {
  return (
    <Page gap={24}>
      <PageHeader flush title="Analytics" description="Understand your spending patterns, savings and financial health." />
      <Stack>
        <HealthScoreCard />
        <SavingsRateCard />
        <CategorySpending />
      </Stack>
      <Stack>
        <TrendChart title="Monthly Income" subtitle="Last 12 months" dataKey="income" color="#10b981" icon={ArrowDownToLine} />
        <TrendChart title="Monthly Expenses" subtitle="Last 12 months" dataKey="expenses" color="#ef4444" icon={ArrowUpFromLine} />
        <TrendChart title="Monthly Savings" subtitle="Income minus expenses" dataKey="balance" color="#6366f1" negativeColor="#ef4444" icon={PiggyBank} />
      </Stack>
      <TopCategories />
    </Page>
  )
}
