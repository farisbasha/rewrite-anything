import { Fragment, useEffect, useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { ArrowDownToLine, ArrowUpFromLine, Wallet, type LucideIcon } from 'lucide-react-native'
import type { PaymentMethod, Transaction, TransactionType } from '../types'
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_METHODS } from '../constants/categories'
import { useFinance } from '../context/FinanceContext'
import { Modal } from '../ui/Modal'
import { Button, Icon } from '../ui/basic'
import { FieldLabel, Input, Select, TextArea } from '../ui/forms'
import { createId } from '../utils/id'
import { parseAmount } from '../utils/currency'
import { todayISO } from '../utils/dates'
import { R, TEXT, alpha, font, useColors } from '../theme'

interface FormState {
  type: TransactionType
  amount: string
  category: string
  date: string
  description: string
  paymentMethod: PaymentMethod
  notes: string
}

interface FormErrors {
  amount?: string
  category?: string
  date?: string
  description?: string
  paymentMethod?: string
}

function blankForm(): FormState {
  return { type: 'expense', amount: '', category: '', date: todayISO(), description: '', paymentMethod: 'UPI', notes: '' }
}

function toFormState(tx: Transaction): FormState {
  return {
    type: tx.type,
    amount: String(tx.amount),
    category: tx.category,
    date: tx.date,
    description: tx.description,
    paymentMethod: tx.paymentMethod,
    notes: tx.notes ?? '',
  }
}

/** The type toggle buttons: `flex h-10 items-center justify-center gap-2 rounded-lg border text-sm font-medium`, aria-pressed (a11y.08). */
function TypeButton({ label, icon, on, tone, onPress }: { label: string; icon: LucideIcon; on: boolean; tone: 'danger' | 'success'; onPress: () => void }) {
  const c = useColors()
  const fg = on ? c[tone] : c.inkSoft
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={{
        flex: 1,
        height: 40,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        borderRadius: R.lg,
        borderWidth: 1,
        borderColor: on ? alpha(c[tone], 0.3) : c.border,
        backgroundColor: on ? (tone === 'danger' ? c.dangerSoft : c.successSoft) : 'transparent',
      }}
    >
      <Icon icon={icon} size={16} color={fg} />
      <Text style={[TEXT.sm, font(500), { color: fg }]}>{label}</Text>
    </Pressable>
  )
}

/**
 * TransactionFormModal.tsx. Validation runs on submit with the source's rules and strings (form.09); a field's error
 * clears when it changes. The form is `space-y-4`; the date and the payment method are `grid-cols-1` at 384 dp.
 */
export function TransactionFormModal({ open, onClose, transaction }: { open: boolean; onClose: () => void; transaction?: Transaction | null }) {
  const c = useColors()
  const { addTransaction, updateTransaction } = useFinance()
  const [form, setForm] = useState<FormState>(blankForm())
  const [errors, setErrors] = useState<FormErrors>({})

  useEffect(() => {
    if (open) {
      setForm(transaction ? toFormState(transaction) : blankForm())
      setErrors({})
    }
  }, [open, transaction])

  const categories = useMemo(() => (form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES), [form.type])

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  function validate(): boolean {
    const next: FormErrors = {}
    if (parseAmount(form.amount) === null) next.amount = 'Enter a valid amount greater than zero.'
    if (!form.category) next.category = 'Choose a category.'
    if (!form.date) next.date = 'Choose a date.'
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) next.date = 'Enter a valid date.'
    if (form.description.trim().length === 0) next.description = 'Add a short description.'
    if (!form.paymentMethod) next.paymentMethod = 'Choose a payment method.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  function handleSubmit() {
    if (!validate()) return
    const amount = parseAmount(form.amount)
    if (amount === null) return
    const now = todayISO()
    const payload: Transaction = {
      id: transaction?.id ?? createId(),
      type: form.type,
      amount,
      category: form.category,
      date: form.date,
      description: form.description.trim(),
      paymentMethod: form.paymentMethod,
      notes: form.notes.trim() || undefined,
      createdAt: transaction?.createdAt ?? now,
    }
    if (transaction) updateTransaction(payload)
    else addTransaction(payload)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={transaction ? 'Edit Transaction' : 'Add Transaction'}
      description={transaction ? 'Update the details of this transaction.' : 'Record an income or expense to keep your finances accurate.'}
      footer={
        <Fragment>
          <Button variant="ghost" onPress={onClose}>
            Cancel
          </Button>
          <Button onPress={handleSubmit} icon={Wallet}>
            {transaction ? 'Save Changes' : 'Add Transaction'}
          </Button>
        </Fragment>
      }
    >
      <View style={{ gap: 16 }}>
        {/* fieldset: the legend `mb-1.5 text-sm font-medium text-ink-soft`, the group `grid grid-cols-2 gap-2` */}
        <View>
          <View style={{ marginBottom: 6 }}>
            <FieldLabel>Transaction Type</FieldLabel>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TypeButton label="Expense" icon={ArrowUpFromLine} tone="danger" on={form.type === 'expense'} onPress={() => set('type', 'expense')} />
            <TypeButton label="Income" icon={ArrowDownToLine} tone="success" on={form.type === 'income'} onPress={() => set('type', 'income')} />
          </View>
        </View>

        <Input
          label="Amount"
          keyboardType="decimal-pad"
          placeholder="0.00"
          value={form.amount}
          onChangeText={(v) => set('amount', v)}
          error={errors.amount}
          prefix="₹"
        />

        <Select
          label="Category"
          value={form.category}
          onChange={(v) => set('category', v)}
          error={errors.category}
          options={[{ value: '', label: 'Select a category', disabled: true }, ...categories.map((x) => ({ value: x.name, label: x.name }))]}
        />

        <View style={{ gap: 16 }}>
          <Input label="Date" value={form.date} onChangeText={(v) => set('date', v)} error={errors.date} />
          <Select
            label="Payment Method"
            value={form.paymentMethod}
            onChange={(v) => set('paymentMethod', v as PaymentMethod)}
            error={errors.paymentMethod}
            options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
          />
        </View>

        <Input label="Description" placeholder="e.g. Monthly grocery shopping" value={form.description} onChangeText={(v) => set('description', v)} error={errors.description} />

        <View style={{ gap: 6 }}>
          {/* text.02: "Notes " and the `<span>(optional)</span>` run in one label */}
          <FieldLabel>
            Notes <Text style={[font(400), { color: c.inkMuted }]}>(optional)</Text>
          </FieldLabel>
          <TextArea label="Notes (optional)" placeholder="Anything you want to remember about this transaction" value={form.notes} onChangeText={(v) => set('notes', v)} />
        </View>
      </View>
    </Modal>
  )
}
