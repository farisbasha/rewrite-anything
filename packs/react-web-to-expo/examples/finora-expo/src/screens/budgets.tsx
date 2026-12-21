import { Fragment, useEffect, useMemo, useState } from 'react'
import { Text, View } from 'react-native'
import { AlertTriangle, Pencil, Target, Trash2, Wallet } from 'lucide-react-native'
import type { Budget, SavingsGoal } from '../types'
import { EXPENSE_CATEGORIES } from '../constants/categories'
import { useFinance } from '../context/FinanceContext'
import { Badge, Button, Card, CategoryIcon, Icon, IconButton, ProgressBar } from '../ui/basic'
import { Input, Select } from '../ui/forms'
import { Modal } from '../ui/Modal'
import { formatCurrency } from '../utils/currency'
import { currentMonthKey, formatDate, formatMonthLabel, shiftMonth, todayISO } from '../utils/dates'
import { getBudgetUsage, getBudgetWarningMessage, isBudgetWarned } from '../utils/budgets'
import { createId } from '../utils/id'
import { R, TEXT, font, useColors } from '../theme'

const STATUS_LABEL = { ok: 'On track', almost: 'Almost reached', exceeded: 'Exceeded' } as const
const STATUS_TONE = { ok: 'success', almost: 'warning', exceeded: 'danger' } as const

/**
 * BudgetCard.tsx: Card `flex flex-col gap-3`: the head row (icon, name and "spent of limit", status badge), the bar
 * with its percent (`w-11 text-right text-sm font-semibold`), the foot row (remaining text, the edit and delete icon
 * buttons named "Edit Food budget" / "Delete Food budget", `p-1.5`, icon 16), and the warning box when the budget is
 * 75 % used or more.
 */
export function BudgetCard({ budget, onEdit, onDelete }: { budget: Budget; onEdit: (b: Budget) => void; onDelete: (b: Budget) => void }) {
  const c = useColors()
  const { transactions, settings } = useFinance()
  const usage = getBudgetUsage(budget, transactions)
  const warned = isBudgetWarned(usage)
  const exceeded = usage.status === 'exceeded'

  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <CategoryIcon category={budget.category} />
        <View style={{ minWidth: 0, flex: 1 }}>
          <Text numberOfLines={1} style={[TEXT.sm, font(600), { color: c.ink }]}>
            {budget.category}
          </Text>
          <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>
            {formatCurrency(usage.spent, settings.currency)} of {formatCurrency(budget.limit, settings.currency)}
          </Text>
        </View>
        <Badge tone={STATUS_TONE[usage.status]}>{STATUS_LABEL[usage.status]}</Badge>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <ProgressBar value={usage.percent} status={usage.status} style={{ flex: 1 }} label={`${budget.category} budget usage`} />
        <Text style={[TEXT.sm, font(600), { width: 44, flexShrink: 0, textAlign: 'right', color: c.ink }]}>{usage.percent.toFixed(0)}%</Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Text style={[TEXT.xs, font(400), { flexShrink: 1, color: c.inkMuted }]}>
          {exceeded
            ? `${formatCurrency(usage.spent - budget.limit, settings.currency)} over budget`
            : `${formatCurrency(usage.remaining, settings.currency)} remaining`}
        </Text>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          <IconButton icon={Pencil} label={`Edit ${budget.category} budget`} onPress={() => onEdit(budget)} />
          <IconButton icon={Trash2} label={`Delete ${budget.category} budget`} onPress={() => onDelete(budget)} />
        </View>
      </View>

      {warned ? (
        <View
          accessibilityRole="alert"
          style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: R.lg, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: exceeded ? c.dangerSoft : c.warningSoft }}
        >
          <Icon icon={AlertTriangle} size={14} color={exceeded ? c.danger : c.warning} style={{ marginTop: 2 }} />
          <Text style={[TEXT.xs, font(400), { flexShrink: 1, color: exceeded ? c.danger : c.warning }]}>
            {budget.category} budget is {exceeded ? 'exceeded' : 'almost reached'}. {getBudgetWarningMessage(budget, usage)}
          </Text>
        </View>
      ) : null}
    </Card>
  )
}

/** GoalCard.tsx: name and "current of target", edit/delete named by the goal, the bar with its percent, the remaining line. */
export function GoalCard({ goal, onEdit, onDelete }: { goal: SavingsGoal; onEdit: (g: SavingsGoal) => void; onDelete: (g: SavingsGoal) => void }) {
  const c = useColors()
  const { settings } = useFinance()
  const percent = goal.target > 0 ? Math.min(100, (goal.current / goal.target) * 100) : 0
  const remaining = Math.max(0, goal.target - goal.current)
  const reached = percent >= 100

  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flexShrink: 1 }}>
          <Text style={[TEXT.sm, font(600), { color: c.ink }]}>{goal.name}</Text>
          <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>
            {formatCurrency(goal.current, settings.currency)} of {formatCurrency(goal.target, settings.currency)}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          <IconButton icon={Pencil} label={`Edit ${goal.name}`} onPress={() => onEdit(goal)} />
          <IconButton icon={Trash2} label={`Delete ${goal.name}`} onPress={() => onDelete(goal)} />
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <ProgressBar value={percent} status="ok" style={{ flex: 1 }} label={`${goal.name} progress`} />
        <Text style={[TEXT.sm, font(600), { width: 44, flexShrink: 0, textAlign: 'right', color: c.ink }]}>{percent.toFixed(0)}%</Text>
      </View>

      <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>
        {reached ? 'Goal reached — well done!' : `${formatCurrency(remaining, settings.currency)} remaining`}
        {goal.targetDate && ` · target ${formatDate(goal.targetDate)}`}
      </Text>
    </Card>
  )
}

interface BudgetForm {
  category: string
  limit: string
  month: string
}

/** BudgetFormModal.tsx. `EMPTY` is computed when the form opens (the original computes it at import, under the frozen clock: same month). */
export function BudgetFormModal({ open, onClose, budget }: { open: boolean; onClose: () => void; budget?: Budget | null }) {
  const { budgets, addBudget, updateBudget } = useFinance()
  const empty = (): BudgetForm => ({ category: '', limit: '', month: currentMonthKey() })
  const [form, setForm] = useState<BudgetForm>(empty)
  const [errors, setErrors] = useState<Partial<Record<keyof BudgetForm, string>>>({})

  useEffect(() => {
    if (open) {
      setForm(budget ? { category: budget.category, limit: String(budget.limit), month: budget.month } : empty())
      setErrors({})
    }
  }, [open, budget])

  const months = useMemo(() => {
    const current = currentMonthKey()
    const list: string[] = []
    for (let offset = 11; offset >= 0; offset--) list.push(shiftMonth(current, -offset))
    return list
  }, [])

  const usedCategories = new Set(budgets.filter((b) => b.month === form.month && b.id !== budget?.id).map((b) => b.category))

  function setField<K extends keyof BudgetForm>(key: K, value: BudgetForm[K]) {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  function handleSubmit() {
    const next: Partial<Record<keyof BudgetForm, string>> = {}
    if (!form.category) next.category = 'Choose a category.'
    const limit = Number(form.limit)
    if (!Number.isFinite(limit) || limit <= 0) next.limit = 'Enter a monthly limit greater than zero.'
    if (!/^\d{4}-\d{2}$/.test(form.month)) next.month = 'Choose a month.'
    setErrors(next)
    if (Object.keys(next).length > 0) return
    const payload: Budget = { id: budget?.id ?? createId(), category: form.category, limit: Math.round(limit), month: form.month }
    if (budget) updateBudget(payload)
    else addBudget(payload)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={budget ? 'Edit Budget' : 'Create Budget'}
      description="Set a monthly spending limit for a category."
      size="sm"
      footer={
        <Fragment>
          <Button variant="ghost" onPress={onClose}>
            Cancel
          </Button>
          <Button onPress={handleSubmit} icon={Wallet}>
            {budget ? 'Save Changes' : 'Create Budget'}
          </Button>
        </Fragment>
      }
    >
      <View style={{ gap: 16 }}>
        <Select
          label="Category"
          value={form.category}
          onChange={(v) => setField('category', v)}
          error={errors.category}
          options={[
            { value: '', label: 'Select a category', disabled: true },
            ...EXPENSE_CATEGORIES.map((x) => ({
              value: x.name,
              label: `${x.name}${usedCategories.has(x.name) ? ' (already budgeted)' : ''}`,
              disabled: usedCategories.has(x.name),
            })),
          ]}
        />
        <Input label="Monthly Limit" keyboardType="decimal-pad" placeholder="0.00" value={form.limit} onChangeText={(v) => setField('limit', v)} error={errors.limit} prefix="₹" />
        <Select label="Month" value={form.month} onChange={(v) => setField('month', v)} error={errors.month} options={months.map((m) => ({ value: m, label: formatMonthLabel(m) }))} />
      </View>
    </Modal>
  )
}

interface GoalForm {
  name: string
  target: string
  current: string
  targetDate: string
}

const EMPTY_GOAL: GoalForm = { name: '', target: '', current: '0', targetDate: '' }

/** GoalFormModal.tsx. */
export function GoalFormModal({ open, onClose, goal }: { open: boolean; onClose: () => void; goal?: SavingsGoal | null }) {
  const { addGoal, updateGoal } = useFinance()
  const [form, setForm] = useState<GoalForm>(EMPTY_GOAL)
  const [errors, setErrors] = useState<Partial<Record<keyof GoalForm, string>>>({})

  useEffect(() => {
    if (open) {
      setForm(goal ? { name: goal.name, target: String(goal.target), current: String(goal.current), targetDate: goal.targetDate ?? '' } : EMPTY_GOAL)
      setErrors({})
    }
  }, [open, goal])

  function setField<K extends keyof GoalForm>(key: K, value: GoalForm[K]) {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  function handleSubmit() {
    const next: Partial<Record<keyof GoalForm, string>> = {}
    if (!form.name.trim()) next.name = 'Give your goal a name.'
    const target = Number(form.target)
    if (!Number.isFinite(target) || target <= 0) next.target = 'Enter a target greater than zero.'
    const current = Number(form.current)
    if (!Number.isFinite(current) || current < 0) next.current = 'Enter a valid current amount.'
    if (form.targetDate && !/^\d{4}-\d{2}-\d{2}$/.test(form.targetDate)) next.targetDate = 'Enter a valid date.'
    setErrors(next)
    if (Object.keys(next).length > 0) return
    const payload: SavingsGoal = {
      id: goal?.id ?? createId(),
      name: form.name.trim(),
      target: Math.round(target),
      current: Math.round(current),
      targetDate: form.targetDate || undefined,
      createdAt: goal?.createdAt ?? todayISO(),
    }
    if (goal) updateGoal(payload)
    else addGoal(payload)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={goal ? 'Edit Goal' : 'Create Goal'}
      description="Define a target amount and track your progress."
      size="sm"
      footer={
        <Fragment>
          <Button variant="ghost" onPress={onClose}>
            Cancel
          </Button>
          <Button onPress={handleSubmit} icon={Target}>
            {goal ? 'Save Changes' : 'Create Goal'}
          </Button>
        </Fragment>
      }
    >
      <View style={{ gap: 16 }}>
        <Input label="Goal Name" placeholder="e.g. Emergency Fund" value={form.name} onChangeText={(v) => setField('name', v)} error={errors.name} />
        <View style={{ gap: 16 }}>
          <Input label="Target Amount" keyboardType="decimal-pad" placeholder="0.00" value={form.target} onChangeText={(v) => setField('target', v)} error={errors.target} prefix="₹" />
          <Input label="Current Amount" keyboardType="decimal-pad" placeholder="0.00" value={form.current} onChangeText={(v) => setField('current', v)} error={errors.current} prefix="₹" />
        </View>
        <Input label="Target Date (optional)" value={form.targetDate} onChangeText={(v) => setField('targetDate', v)} error={errors.targetDate} />
      </View>
    </Modal>
  )
}
