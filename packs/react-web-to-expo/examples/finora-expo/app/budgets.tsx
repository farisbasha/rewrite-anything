import { useMemo, useState } from 'react'
import { Text, View } from 'react-native'
import { PiggyBank, Plus, Target } from 'lucide-react-native'
import type { Budget, SavingsGoal } from '../src/types'
import { useFinance } from '../src/context/FinanceContext'
import { Button, EmptyState, PageHeader } from '../src/ui/basic'
import { ConfirmDialog } from '../src/ui/Modal'
import { Page } from '../src/ui/Page'
import { MonthSelector } from '../src/screens/MonthSelector'
import { BudgetCard, BudgetFormModal, GoalCard, GoalFormModal } from '../src/screens/budgets'
import { currentMonthKey } from '../src/utils/dates'
import { TEXT, font, useColors, wide } from '../src/theme'

/**
 * Budgets.tsx (route "/budgets"). Section headings are `text-sm font-semibold uppercase tracking-wide text-ink-muted`:
 * the source string with `textTransform: 'uppercase'` (text.07) and 0.025em tracking (text.08). The monthly section is
 * `mb-10`, its heading `mb-4`; the goals heading row `mb-4 flex items-center justify-between`.
 */
export default function Budgets() {
  const c = useColors()
  const { budgets, goals, deleteBudget, deleteGoal } = useFinance()
  const [monthKey, setMonthKey] = useState(currentMonthKey())

  const [budgetModalOpen, setBudgetModalOpen] = useState(false)
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null)
  const [goalModalOpen, setGoalModalOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null)
  const [deletingBudget, setDeletingBudget] = useState<Budget | null>(null)
  const [deletingGoal, setDeletingGoal] = useState<SavingsGoal | null>(null)

  const monthBudgets = useMemo(() => budgets.filter((b) => b.month === monthKey), [budgets, monthKey])
  const sectionTitle = [TEXT.sm, font(600), wide(14), { textTransform: 'uppercase' as const, color: c.inkMuted }]

  const newBudget = () => {
    setEditingBudget(null)
    setBudgetModalOpen(true)
  }
  const newGoal = () => {
    setEditingGoal(null)
    setGoalModalOpen(true)
  }

  return (
    <Page>
      <PageHeader
        title="Budgets"
        description="Set monthly limits and keep your spending in check."
        actions={
          <Button onPress={newBudget} icon={Plus}>
            Create Budget
          </Button>
        }
      />

      <View style={{ marginBottom: 24 }}>
        <MonthSelector value={monthKey} onChange={setMonthKey} />
      </View>

      <View style={{ marginBottom: 40 }}>
        <Text accessibilityRole="header" style={[sectionTitle, { marginBottom: 16 }]}>
          Monthly Budgets
        </Text>
        {monthBudgets.length === 0 ? (
          <EmptyState
            icon={PiggyBank}
            title="No budgets for this month"
            description="Create a budget to set a spending limit for a category."
            action={
              <Button onPress={newBudget} icon={Plus}>
                Create Budget
              </Button>
            }
          />
        ) : (
          <View style={{ gap: 16 }}>
            {monthBudgets.map((budget) => (
              <BudgetCard
                key={budget.id}
                budget={budget}
                onEdit={(b) => {
                  setEditingBudget(b)
                  setBudgetModalOpen(true)
                }}
                onDelete={setDeletingBudget}
              />
            ))}
          </View>
        )}
      </View>

      <View>
        <View style={{ marginBottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text accessibilityRole="header" style={sectionTitle}>
            Savings Goals
          </Text>
          <Button variant="secondary" size="sm" onPress={newGoal} icon={Plus}>
            Add Goal
          </Button>
        </View>
        {goals.length === 0 ? (
          <EmptyState
            icon={Target}
            title="No savings goals yet"
            description="Create a goal and watch your progress grow as you save."
            action={
              <Button onPress={newGoal} icon={Plus}>
                Create Goal
              </Button>
            }
          />
        ) : (
          <View style={{ gap: 16 }}>
            {goals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                onEdit={(g) => {
                  setEditingGoal(g)
                  setGoalModalOpen(true)
                }}
                onDelete={setDeletingGoal}
              />
            ))}
          </View>
        )}
      </View>

      <BudgetFormModal open={budgetModalOpen} onClose={() => setBudgetModalOpen(false)} budget={editingBudget} />
      <GoalFormModal open={goalModalOpen} onClose={() => setGoalModalOpen(false)} goal={editingGoal} />

      <ConfirmDialog
        open={deletingBudget !== null}
        title="Delete Budget"
        message={`Delete the ${deletingBudget?.category} budget? This action cannot be undone.`}
        confirmLabel="Delete"
        onCancel={() => setDeletingBudget(null)}
        onConfirm={() => {
          if (deletingBudget) deleteBudget(deletingBudget.id)
          setDeletingBudget(null)
        }}
      />
      <ConfirmDialog
        open={deletingGoal !== null}
        title="Delete Goal"
        message={`Delete the savings goal "${deletingGoal?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        onCancel={() => setDeletingGoal(null)}
        onConfirm={() => {
          if (deletingGoal) deleteGoal(deletingGoal.id)
          setDeletingGoal(null)
        }}
      />
    </Page>
  )
}
