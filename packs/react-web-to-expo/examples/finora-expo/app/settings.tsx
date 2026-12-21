import { Fragment, useEffect, useState } from 'react'
import { Pressable, Share, Text, View } from 'react-native'
import { AlertTriangle, Database, Download, Laptop, Moon, Save, Sun, Upload, UserRound, type LucideIcon } from 'lucide-react-native'
import type { ImportResult, ThemePreference } from '../src/types'
import { useFinance } from '../src/context/FinanceContext'
import { useToast } from '../src/context/ToastContext'
import { CURRENCIES } from '../src/constants'
import { Button, Card, CardTitle, Icon, IconChip, PageHeader } from '../src/ui/basic'
import { Input, Select } from '../src/ui/forms'
import { Modal } from '../src/ui/Modal'
import { Page } from '../src/ui/Page'
import { generateCSV } from '../src/utils/csv'
import { R, TEXT, alpha, font, relaxed, useColors } from '../src/theme'

/** A settings card head: `mb-5 flex items-center gap-2`, the brand chip, the title block. */
function Head({ icon, title, subtitle }: { icon: LucideIcon; title: string; subtitle: string }) {
  const c = useColors()
  return (
    <View style={{ marginBottom: 20, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <IconChip icon={icon} bg={c.brandSoft} fg={c.brand} />
      <CardTitle title={title} subtitle={subtitle} />
    </View>
  )
}

/** ProfileSection.tsx: a one-column form at 384 dp (`grid max-w-2xl grid-cols-1 gap-4`), the save button in `flex items-end` (its own width). */
function ProfileSection() {
  const { settings, updateSettings } = useFinance()
  const { toast } = useToast()
  const [name, setName] = useState(settings.name)
  const [currency, setCurrency] = useState(settings.currency)
  const [target, setTarget] = useState(String(settings.monthlyIncomeTarget))
  const [errors, setErrors] = useState<{ name?: string; target?: string }>({})

  useEffect(() => {
    setName(settings.name)
    setCurrency(settings.currency)
    setTarget(String(settings.monthlyIncomeTarget))
  }, [settings.name, settings.currency, settings.monthlyIncomeTarget])

  function handleSave() {
    const next: { name?: string; target?: string } = {}
    if (!name.trim()) next.name = 'Name cannot be empty.'
    const targetNum = Number(target)
    if (!Number.isFinite(targetNum) || targetNum < 0) next.target = 'Enter a valid target.'
    setErrors(next)
    if (Object.keys(next).length > 0) return
    updateSettings({ name: name.trim(), currency, monthlyIncomeTarget: targetNum })
    toast('Profile updated.')
  }

  return (
    <Card>
      <Head icon={UserRound} title="Profile" subtitle="How Finora greets you and presents amounts." />
      <View style={{ gap: 16 }}>
        <Input label="Name" value={name} onChangeText={setName} error={errors.name} onSubmitEditing={handleSave} />
        <Select label="Currency" value={currency} onChange={setCurrency} options={CURRENCIES.map((x) => ({ value: x.code, label: `${x.symbol} ${x.code} — ${x.label}` }))} />
        <Input
          label="Monthly Income Target"
          keyboardType="decimal-pad"
          placeholder="0.00"
          value={target}
          onChangeText={setTarget}
          error={errors.target}
          prefix="₹"
          onSubmitEditing={handleSave}
        />
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <Button onPress={handleSave} icon={Save}>
            Save Profile
          </Button>
        </View>
      </View>
    </Card>
  )
}

const OPTIONS: { value: ThemePreference; label: string; icon: LucideIcon; description: string }[] = [
  { value: 'light', label: 'Light', icon: Sun, description: 'Bright and airy' },
  { value: 'dark', label: 'Dark', icon: Moon, description: 'Easy on the eyes' },
  { value: 'system', label: 'System', icon: Laptop, description: 'Follow your device' },
]

/**
 * AppearanceSection.tsx: the options are `<button role="radio" aria-checked>`; a11y.09 maps aria-checked to `checked`.
 * The role: the web tree lists these as buttons with a checked state, and the in-app walker turns a React Native
 * "radio" into a checkbox, so the port keeps the button role and sets `checked` (no rule of the pack: PORT-LOG.md).
 * Each is `flex flex-col items-start gap-2 rounded-xl border p-4`, the selected one `border-brand bg-brand-soft/60`
 * (`ring-1 ring-brand/40` is a box-shadow: not drawn). Its name is its text, blocks joined with a space (a11y.02).
 */
function AppearanceSection() {
  const c = useColors()
  const { settings, updateSettings } = useFinance()
  const { toast } = useToast()
  return (
    <Card>
      <Head icon={Laptop} title="Appearance" subtitle="Choose how Finora looks." />
      <View style={{ gap: 12 }}>
        {OPTIONS.map((option) => {
          const selected = settings.theme === option.value
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityLabel={`${option.label} ${option.description}`}
              accessibilityState={{ checked: selected }}
              onPress={() => {
                updateSettings({ theme: option.value })
                toast(`Theme set to ${option.label.toLowerCase()}.`)
              }}
              style={{ alignItems: 'flex-start', gap: 8, borderRadius: R.xl, borderWidth: 1, borderColor: selected ? c.brand : c.border, backgroundColor: selected ? alpha(c.brandSoft, 0.6) : 'transparent', padding: 16 }}
            >
              <Icon icon={option.icon} size={20} color={selected ? c.brand : c.inkMuted} />
              <View>
                <Text style={[TEXT.sm, font(500), { color: c.ink }]}>{option.label}</Text>
                <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>{option.description}</Text>
              </View>
            </Pressable>
          )
        })}
      </View>
    </Card>
  )
}

/** DataSection.tsx (with ImportReportModal). */
function DataSection({ onExport, onReset, importResult, onCloseReport }: { onExport: () => void; onReset: () => void; importResult: ImportResult | null; onCloseReport: () => void }) {
  const c = useColors()
  const tile = { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: R.xl, borderWidth: 1, borderColor: c.border, padding: 16 } as const
  return (
    <Card>
      <Head icon={Database} title="Data" subtitle="Export, import or reset your local data." />
      <View style={{ gap: 12 }}>
        {/* the <label> with a screen-reader-only <input type="file">: no file picker without a new native module
            (PORT-LOG.md); the input's name stays as a label (a11y.06), the visible texts as texts */}
        <View style={tile}>
          <IconChip icon={Upload} bg={c.surface2} fg={c.inkSoft} />
          <View style={{ flex: 1 }}>
            <Text style={[TEXT.sm, font(500), { color: c.ink }]}>Import CSV</Text>
            <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>Bring transactions back from a file</Text>
          </View>
          <View accessible accessibilityLabel="Import CSVBring transactions back from a file" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }} />
        </View>

        <Pressable accessibilityRole="button" accessibilityLabel="Export CSV Download all transactions" onPress={onExport} style={tile}>
          <IconChip icon={Download} bg={c.surface2} fg={c.inkSoft} />
          <View>
            <Text style={[TEXT.sm, font(500), { color: c.ink }]}>Export CSV</Text>
            <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>Download all transactions</Text>
          </View>
        </Pressable>
      </View>

      {/* mt-6 rounded-xl border border-danger/25 bg-danger-soft/60 p-4; flex-col gap-3 at 384 dp */}
      <View style={{ marginTop: 24, borderRadius: R.xl, borderWidth: 1, borderColor: alpha(c.danger, 0.25), backgroundColor: alpha(c.dangerSoft, 0.6), padding: 16 }}>
        <View style={{ gap: 12 }}>
          <View>
            <Text style={[TEXT.sm, font(500), { color: c.danger }]}>Reset all data</Text>
            <Text style={[TEXT.xs, font(400), { marginTop: 2, color: alpha(c.danger, 0.9) }]}>
              Permanently removes every transaction, budget, goal and recurring schedule stored in this browser.
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reset data"
            onPress={onReset}
            style={{ alignSelf: 'flex-start', flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: R.lg, borderWidth: 1, borderColor: alpha(c.danger, 0.4), paddingHorizontal: 16, paddingVertical: 8 }}
          >
            <Text style={[TEXT.sm, font(500), { color: c.danger }]}>Reset data</Text>
          </Pressable>
        </View>
      </View>

      <Modal
        open={importResult !== null}
        onClose={onCloseReport}
        title="Import completed"
        description="Here's what happened with your CSV file."
        footer={
          <Button variant="secondary" onPress={onCloseReport}>
            Close
          </Button>
        }
      >
        {importResult ? (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {[
              { n: importResult.total, label: 'Rows processed', fg: c.ink, sub: c.inkMuted, bg: c.surface2, border: c.border },
              { n: importResult.imported, label: 'Imported', fg: c.success, sub: c.success, bg: c.successSoft, border: alpha(c.success, 0.2) },
              { n: importResult.failed, label: 'Failed', fg: c.danger, sub: c.danger, bg: c.dangerSoft, border: alpha(c.danger, 0.2) },
            ].map((x) => (
              <View key={x.label} style={{ flex: 1, alignItems: 'center', borderRadius: R.xl, borderWidth: 1, borderColor: x.border, backgroundColor: x.bg, padding: 12 }}>
                <Text style={[TEXT['2xl'], font(600), { color: x.fg }]}>{x.n}</Text>
                <Text style={[TEXT.xs, font(400), { color: x.sub }]}>{x.label}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </Modal>
    </Card>
  )
}

/** Settings.tsx (route "/settings"): `space-y-6`, the three sections and the reset confirmation. */
export default function Settings() {
  const c = useColors()
  const { transactions, resetAll } = useFinance()
  const { toast } = useToast()
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [resetDialogOpen, setResetDialogOpen] = useState(false)
  const [resetConfirmation, setResetConfirmation] = useState('')

  // The web downloads a CSV file; the port hands the same text to the system share sheet (no new module).
  function handleExport() {
    const csv = generateCSV(transactions)
    Share.share({ message: csv }).catch(() => undefined)
    toast(transactions.length > 0 ? `Exported ${transactions.length} transactions.` : 'Nothing to export yet.')
  }

  function handleReset() {
    if (resetConfirmation.trim().toUpperCase() !== 'RESET') return
    resetAll()
    setResetDialogOpen(false)
    setResetConfirmation('')
    toast('All data has been reset.')
  }

  const canReset = resetConfirmation.trim().toUpperCase() === 'RESET'

  return (
    <Page gap={24}>
      <PageHeader flush title="Settings" description="Manage your profile, appearance and data." />
      <ProfileSection />
      <AppearanceSection />
      <DataSection
        onExport={handleExport}
        onReset={() => {
          setResetConfirmation('')
          setResetDialogOpen(true)
        }}
        importResult={importResult}
        onCloseReport={() => setImportResult(null)}
      />

      <Modal
        open={resetDialogOpen}
        onClose={() => setResetDialogOpen(false)}
        title="Are you sure?"
        description="This will permanently remove all locally stored financial data."
        size="sm"
        footer={
          <Fragment>
            <Button variant="ghost" onPress={() => setResetDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" disabled={!canReset} onPress={handleReset}>
              Delete everything
            </Button>
          </Fragment>
        }
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
          <View style={{ marginTop: 2, width: 36, height: 36, flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: R.full, backgroundColor: c.dangerSoft }}>
            <Icon icon={AlertTriangle} size={18} color={c.danger} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[TEXT.sm, font(400), relaxed(14), { marginBottom: 12, color: c.inkSoft }]}>
              This deletes your transactions, budgets, savings goals and recurring schedules. Your profile and theme settings are kept. This cannot be undone.
            </Text>
            <Input label="Type RESET to confirm" placeholder="RESET" value={resetConfirmation} onChangeText={setResetConfirmation} />
          </View>
        </View>
      </Modal>
    </Page>
  )
}
