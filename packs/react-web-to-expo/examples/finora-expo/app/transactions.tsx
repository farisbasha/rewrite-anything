import { useMemo, useState } from 'react'
import { View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { Plus, ReceiptText } from 'lucide-react-native'
import type { Transaction } from '../src/types'
import { useFinance } from '../src/context/FinanceContext'
import { Button, EmptyState, PageHeader } from '../src/ui/basic'
import { ConfirmDialog } from '../src/ui/Modal'
import { Page } from '../src/ui/Page'
import { DEFAULT_FILTERS, type TransactionFiltersState } from '../src/types/filters'
import { TransactionFilters, TransactionList } from '../src/screens/transactions'
import { TransactionFormModal } from '../src/screens/TransactionFormModal'

/** Transactions.tsx (route "/transactions"): filters, the filtered list, the add/edit form and the delete confirmation. */
export default function Transactions() {
  const { transactions, settings, deleteTransaction } = useFinance()
  // routing.04: useSearchParams' `highlight` (from the header search)
  const params = useLocalSearchParams<{ highlight?: string }>()
  const highlightId = typeof params.highlight === 'string' ? params.highlight : undefined

  const [filters, setFilters] = useState<TransactionFiltersState>(DEFAULT_FILTERS)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [deleting, setDeleting] = useState<Transaction | null>(null)

  function patchFilters(patch: Partial<TransactionFiltersState>) {
    setFilters((f) => ({ ...f, ...patch }))
  }

  const filtered = useMemo(() => {
    let list = [...transactions]
    if (filters.query.trim()) {
      const q = filters.query.trim().toLowerCase()
      list = list.filter(
        (t) =>
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.paymentMethod.toLowerCase().includes(q) ||
          (t.notes ?? '').toLowerCase().includes(q),
      )
    }
    if (filters.from) list = list.filter((t) => t.date >= filters.from)
    if (filters.to) list = list.filter((t) => t.date <= filters.to)
    if (filters.category) list = list.filter((t) => t.category === filters.category)
    if (filters.type) list = list.filter((t) => t.type === filters.type)
    if (filters.paymentMethod) list = list.filter((t) => t.paymentMethod === filters.paymentMethod)
    switch (filters.sort) {
      case 'newest':
        list.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
        break
      case 'oldest':
        list.sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
        break
      case 'highest':
        list.sort((a, b) => b.amount - a.amount)
        break
      case 'lowest':
        list.sort((a, b) => a.amount - b.amount)
        break
    }
    if (highlightId) {
      const idx = list.findIndex((t) => t.id === highlightId)
      if (idx > 0) {
        const [highlighted] = list.splice(idx, 1)
        list.unshift(highlighted)
      }
    }
    return list
  }, [transactions, filters, highlightId])

  function openAdd() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(tx: Transaction) {
    setEditing(tx)
    setFormOpen(true)
  }

  return (
    <Page>
      <PageHeader
        title="Transactions"
        description="Manage your income and expenses."
        actions={
          <Button onPress={openAdd} icon={Plus}>
            Add Transaction
          </Button>
        }
      />

      {transactions.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No transactions yet"
          description="Start tracking your finances by adding your first transaction."
          action={
            <Button onPress={openAdd} icon={Plus}>
              Add Transaction
            </Button>
          }
        />
      ) : (
        <View>
          <TransactionFilters filters={filters} onChange={patchFilters} resultCount={filtered.length} totalCount={transactions.length} />
          {filtered.length === 0 ? (
            <EmptyState icon={ReceiptText} title="No matching transactions" description="Try adjusting your search or clearing the active filters." />
          ) : (
            <TransactionList transactions={filtered} currency={settings.currency} highlightId={highlightId} onEdit={openEdit} onDelete={setDeleting} />
          )}
        </View>
      )}

      <TransactionFormModal open={formOpen} onClose={() => setFormOpen(false)} transaction={editing} />

      <ConfirmDialog
        open={deleting !== null}
        title="Delete Transaction"
        message={`Are you sure you want to delete "${deleting?.description}"? This action cannot be undone.`}
        confirmLabel="Delete"
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteTransaction(deleting.id)
          setDeleting(null)
        }}
      />
    </Page>
  )
}
