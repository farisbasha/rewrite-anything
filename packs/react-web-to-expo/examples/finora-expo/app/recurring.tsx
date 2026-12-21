import { Fragment, useEffect, useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { CalendarClock, Pencil, Play, Plus, Repeat, Trash2 } from 'lucide-react-native'
import type { RecurringFrequency, RecurringTransaction, TransactionType } from '../src/types'
import { EXPENSE_CATEGORIES, FREQUENCY_LABELS, INCOME_CATEGORIES, RECURRING_FREQUENCIES, getCategoryMeta } from '../src/constants/categories'
import { useFinance } from '../src/context/FinanceContext'
import { useToast } from '../src/context/ToastContext'
import { Badge, Button, Card, CategoryIcon, EmptyState, Icon, IconButton, PageHeader } from '../src/ui/basic'
import { Input, Select } from '../src/ui/forms'
import { ConfirmDialog, Modal } from '../src/ui/Modal'
import { Page } from '../src/ui/Page'
import { formatCurrency } from '../src/utils/currency'
import { formatDate, todayISO } from '../src/utils/dates'
import { createId } from '../src/utils/id'
import { R, TEXT, font, useColors } from '../src/theme'

/**
 * RecurringCard.tsx: Card gap-3; the head row (icon, name and the category line `flex items-center gap-1` with its
 * small icon, the type badge); the amount `text-lg font-semibold` over the frequency, and "Next: <date>" (`inline-flex`:
 * the icon and one text, "Next: " and the date are adjacent text nodes, text.12); the foot row `flex-wrap
 * justify-between gap-2 border-t pt-3`: "Generate next occurrence" (`bg-brand-soft px-3 py-1.5 text-xs font-medium`)
 * and the edit/delete icon buttons named by the item.
 */
function RecurringCard({ item, onEdit, onDelete, onGenerate }: { item: RecurringTransaction; onEdit: (i: RecurringTransaction) => void; onDelete: (i: RecurringTransaction) => void; onGenerate: (i: RecurringTransaction) => void }) {
  const c = useColors()
  const { settings } = useFinance()
  const meta = getCategoryMeta(item.category)
  const income = item.type === 'income'

  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <CategoryIcon category={item.category} />
        <View style={{ minWidth: 0, flex: 1 }}>
          <Text numberOfLines={1} style={[TEXT.sm, font(600), { color: c.ink }]}>
            {item.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icon icon={meta.icon} size={12} color={c.inkMuted} />
            <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>{item.category}</Text>
          </View>
        </View>
        <Badge tone={income ? 'success' : 'danger'}>{income ? 'Income' : 'Expense'}</Badge>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <View>
          <Text style={[TEXT.lg, font(600), { color: income ? c.success : c.danger }]}>
            {income ? '+' : '-'}
            {formatCurrency(item.amount, settings.currency)}
          </Text>
          <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>{FREQUENCY_LABELS[item.frequency]}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icon icon={CalendarClock} size={14} color={c.inkMuted} />
          <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>Next: {formatDate(item.nextDate)}</Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 12 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Generate next occurrence"
          onPress={() => onGenerate(item)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: R.lg, backgroundColor: c.brandSoft, paddingHorizontal: 12, paddingVertical: 6 }}
        >
          <Icon icon={Play} size={14} color={c.brand} />
          <Text style={[TEXT.xs, font(500), { color: c.brand }]}>Generate next occurrence</Text>
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          <IconButton icon={Pencil} label={`Edit ${item.name}`} onPress={() => onEdit(item)} />
          <IconButton icon={Trash2} label={`Delete ${item.name}`} onPress={() => onDelete(item)} />
        </View>
      </View>
    </Card>
  )
}

interface FormState {
  name: string
  amount: string
  type: TransactionType
  category: string
  frequency: RecurringFrequency
  nextDate: string
}

/** RecurringFormModal.tsx: the pairs are `grid-cols-1` at 384 dp. EMPTY is built when the form opens (the original builds it at import, under the frozen clock: same day). */
function RecurringFormModal({ open, onClose, item }: { open: boolean; onClose: () => void; item?: RecurringTransaction | null }) {
  const { addRecurring, updateRecurring } = useFinance()
  const empty = (): FormState => ({ name: '', amount: '', type: 'expense', category: '', frequency: 'monthly', nextDate: todayISO() })
  const [form, setForm] = useState<FormState>(empty)
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({})

  useEffect(() => {
    if (open) {
      setForm(
        item
          ? { name: item.name, amount: String(item.amount), type: item.type, category: item.category, frequency: item.frequency, nextDate: item.nextDate }
          : empty(),
      )
      setErrors({})
    }
  }, [open, item])

  const categories = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  function handleSubmit() {
    const next: Partial<Record<keyof FormState, string>> = {}
    if (!form.name.trim()) next.name = 'Give this transaction a name.'
    const amount = Number(form.amount)
    if (!Number.isFinite(amount) || amount <= 0) next.amount = 'Enter an amount greater than zero.'
    if (!form.category) next.category = 'Choose a category.'
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.nextDate)) next.nextDate = 'Choose a valid date.'
    setErrors(next)
    if (Object.keys(next).length > 0) return
    const payload: RecurringTransaction = {
      id: item?.id ?? createId(),
      name: form.name.trim(),
      amount: Math.round(amount),
      type: form.type,
      category: form.category,
      frequency: form.frequency,
      nextDate: form.nextDate,
    }
    if (item) updateRecurring(payload)
    else addRecurring(payload)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? 'Edit Recurring Transaction' : 'Add Recurring Transaction'}
      description="A transaction that repeats on a schedule."
      size="md"
      footer={
        <Fragment>
          <Button variant="ghost" onPress={onClose}>
            Cancel
          </Button>
          <Button onPress={handleSubmit} icon={Repeat}>
            {item ? 'Save Changes' : 'Add Transaction'}
          </Button>
        </Fragment>
      }
    >
      <View style={{ gap: 16 }}>
        <View style={{ gap: 16 }}>
          <Input label="Name" placeholder="e.g. Netflix" value={form.name} onChangeText={(v) => setField('name', v)} error={errors.name} />
          <Input label="Amount" keyboardType="decimal-pad" placeholder="0.00" value={form.amount} onChangeText={(v) => setField('amount', v)} error={errors.amount} prefix="₹" />
        </View>
        <View style={{ gap: 16 }}>
          <Select
            label="Type"
            value={form.type}
            onChange={(v) => setField('type', v as TransactionType)}
            options={[
              { value: 'expense', label: 'Expense' },
              { value: 'income', label: 'Income' },
            ]}
          />
          <Select
            label="Category"
            value={form.category}
            onChange={(v) => setField('category', v)}
            error={errors.category}
            options={[{ value: '', label: 'Select a category', disabled: true }, ...categories.map((x) => ({ value: x.name, label: x.name }))]}
          />
        </View>
        <View style={{ gap: 16 }}>
          <Select
            label="Frequency"
            value={form.frequency}
            onChange={(v) => setField('frequency', v as RecurringFrequency)}
            options={RECURRING_FREQUENCIES.map((f) => ({ value: f, label: FREQUENCY_LABELS[f] }))}
          />
          <Input label="Next Occurrence Date" value={form.nextDate} onChangeText={(v) => setField('nextDate', v)} error={errors.nextDate} />
        </View>
      </View>
    </Modal>
  )
}

/** Recurring.tsx (route "/recurring"): the items sorted by their next date, the toast after "Generate next occurrence". */
export default function Recurring() {
  const { recurring, settings, deleteRecurring, generateOccurrence } = useFinance()
  const { toast } = useToast()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<RecurringTransaction | null>(null)
  const [deleting, setDeleting] = useState<RecurringTransaction | null>(null)

  const sorted = useMemo(() => [...recurring].sort((a, b) => a.nextDate.localeCompare(b.nextDate)), [recurring])

  function handleGenerate(item: RecurringTransaction) {
    generateOccurrence(item.id)
    toast(`${item.name} added as a ${item.type} of ${formatCurrency(item.amount, settings.currency)}.`)
  }

  const add = () => {
    setEditing(null)
    setModalOpen(true)
  }

  return (
    <Page>
      <PageHeader
        title="Recurring Transactions"
        description="Automate recurring income and expenses like rent, salary and subscriptions."
        actions={
          <Button onPress={add} icon={Plus}>
            Add Recurring
          </Button>
        }
      />
      {sorted.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="No recurring transactions"
          description="Add a recurring income or expense, then generate occurrences whenever they land."
          action={
            <Button onPress={add} icon={Plus}>
              Add Recurring
            </Button>
          }
        />
      ) : (
        <View style={{ gap: 16 }}>
          {sorted.map((item) => (
            <RecurringCard
              key={item.id}
              item={item}
              onEdit={(i) => {
                setEditing(i)
                setModalOpen(true)
              }}
              onDelete={setDeleting}
              onGenerate={handleGenerate}
            />
          ))}
        </View>
      )}

      <RecurringFormModal open={modalOpen} onClose={() => setModalOpen(false)} item={editing} />
      <ConfirmDialog
        open={deleting !== null}
        title="Delete Recurring Transaction"
        message={`Delete "${deleting?.name}"? This removes the schedule but not transactions already recorded.`}
        confirmLabel="Delete"
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteRecurring(deleting.id)
          setDeleting(null)
        }}
      />
    </Page>
  )
}
