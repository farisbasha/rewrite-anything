import { useMemo, useState } from 'react'
import { Text, View } from 'react-native'
import { Plus } from 'lucide-react-native'
import { useFinance } from '../src/context/FinanceContext'
import { Button } from '../src/ui/basic'
import { Page } from '../src/ui/Page'
import { MonthSelector } from '../src/screens/MonthSelector'
import { BudgetOverview, ExpenseBreakdown, RecentTransactions, SavingsGoalWidget, SpendingChart, SummaryCards } from '../src/screens/dashboard'
import { TransactionFormModal } from '../src/screens/TransactionFormModal'
import { currentMonthKey } from '../src/utils/dates'
import { TEXT, font, tight, useColors } from '../src/theme'

function greeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

/**
 * Dashboard.tsx (route "/", routing.01): `space-y-6`. The heading block is `flex flex-col gap-4` (sm:flex-row does not
 * apply): the title and subtitle, then `flex flex-col gap-2` with the month selector and the full-width "Add
 * Transaction" button (a column stretches it). The grids are one column at 384 dp, `gap-6`.
 */
export default function Dashboard() {
  const c = useColors()
  const { settings } = useFinance()
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey())
  const [formOpen, setFormOpen] = useState(false)

  const heading = useMemo(() => `${greeting()}, ${settings.name || 'there'}`, [settings.name])

  return (
    <Page gap={24}>
      <View style={{ gap: 16 }}>
        <View>
          <Text accessibilityRole="header" style={[TEXT.xl, font(600), tight(20), { color: c.ink }]}>
            {heading}
          </Text>
          <Text style={[TEXT.sm, font(400), { marginTop: 4, color: c.inkMuted }]}>Here&apos;s your financial overview.</Text>
        </View>
        <View style={{ gap: 8 }}>
          <MonthSelector value={selectedMonth} onChange={setSelectedMonth} />
          <Button onPress={() => setFormOpen(true)} icon={Plus}>
            Add Transaction
          </Button>
        </View>
      </View>

      <SummaryCards monthKey={selectedMonth} />

      <View style={{ gap: 24 }}>
        <SpendingChart monthKey={selectedMonth} />
        <ExpenseBreakdown monthKey={selectedMonth} />
      </View>

      <View style={{ gap: 24 }}>
        <BudgetOverview monthKey={selectedMonth} />
        <SavingsGoalWidget />
        <RecentTransactions />
      </View>

      <TransactionFormModal open={formOpen} onClose={() => setFormOpen(false)} />
    </Page>
  )
}
