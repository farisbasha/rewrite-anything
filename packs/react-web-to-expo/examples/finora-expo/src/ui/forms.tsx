import { useState, type ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type KeyboardTypeOptions } from 'react-native'
import { AlertCircle, ChevronDown } from 'lucide-react-native'
import { Portal } from './Portal'
import { Icon } from './basic'
import { R, SCRIM, TEXT, alpha, font, useColors } from '../theme'

/** form.09: the error line of Input.tsx / Select.tsx: `flex items-center gap-1 text-xs text-danger`, icon h-3.5 then the text (text.14: two items in a row). */
export function FieldError({ message }: { message: string }) {
  const c = useColors()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Icon icon={AlertCircle} size={14} color={c.danger} />
      <Text style={[TEXT.xs, font(400), { flexShrink: 1, color: c.danger }]}>{message}</Text>
    </View>
  )
}

/** The label of a field: `text-sm font-medium text-ink-soft` (form.01: a Text above the field). */
export function FieldLabel({ children }: { children: ReactNode }) {
  const c = useColors()
  return <Text style={[TEXT.sm, font(500), { color: c.inkSoft }]}>{children}</Text>
}

/** The `₹` prefix: `absolute inset-y-0 left-3 flex items-center`, `text-sm font-medium text-ink-muted`, drawn over the field. */
function Prefix({ text }: { text: string }) {
  const c = useColors()
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 12, justifyContent: 'center', zIndex: 1 }}>
      <Text style={[TEXT.sm, font(500), { color: c.inkMuted }]}>{text}</Text>
    </View>
  )
}

/**
 * Input.tsx: `flex flex-col gap-1.5`, label, then `h-9.5 w-full rounded-lg border bg-surface px-3 text-sm text-ink`,
 * `pl-9` with an icon, `border-danger` with an error, then the error or the hint. form.01 the label above, the field
 * named by its label; form.07 `placeholder:text-ink-muted`; form.04 the value as the field's text.
 */
export function Input({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  hint,
  prefix,
  icon,
  keyboardType,
  onSubmitEditing,
}: {
  label?: string
  value: string
  onChangeText: (v: string) => void
  placeholder?: string
  error?: string
  hint?: string
  prefix?: string
  icon?: ReactNode
  keyboardType?: KeyboardTypeOptions
  onSubmitEditing?: () => void
}) {
  const c = useColors()
  const [focused, setFocused] = useState(false)
  return (
    <View style={{ gap: 6 }}>
      {label ? <FieldLabel>{label}</FieldLabel> : null}
      <View>
        {prefix ? <Prefix text={prefix} /> : null}
        {icon ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 12, justifyContent: 'center', zIndex: 1 }}>
            {icon}
          </View>
        ) : null}
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={c.inkMuted}
          keyboardType={keyboardType}
          onSubmitEditing={onSubmitEditing}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[
            styles.field,
            font(400),
            {
              color: c.ink,
              backgroundColor: c.surface,
              borderColor: error ? c.danger : focused ? c.brand : c.border,
              paddingLeft: prefix || icon ? 36 : 12,
            },
          ]}
        />
      </View>
      {error ? <FieldError message={error} /> : hint ? <Text style={[TEXT.xs, font(400), { color: c.inkMuted }]}>{hint}</Text> : null}
    </View>
  )
}

/**
 * The notes `<textarea rows={2}>` of TransactionFormModal: `w-full resize-none rounded-lg border px-3 py-2 text-sm`.
 * Its height comes from `rows`: 2 lines of 20 + 8 + 8 padding + 2 border = 58.
 */
export function TextArea({ value, onChangeText, placeholder, label }: { value: string; onChangeText: (v: string) => void; placeholder: string; label: string }) {
  const c = useColors()
  return (
    <TextInput
      accessibilityLabel={label}
      multiline
      numberOfLines={2}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={c.inkMuted}
      textAlignVertical="top"
      style={[
        TEXT.sm,
        font(400),
        { height: 58, borderWidth: 1, borderRadius: R.lg, borderColor: c.border, backgroundColor: c.surface, color: c.ink, paddingHorizontal: 12, paddingVertical: 8, includeFontPadding: false },
      ]}
    />
  )
}

export interface Option {
  value: string
  label: string
  disabled?: boolean
}

/**
 * Select.tsx, by form.13: a controlled TextInput whose value is the selected option's text, named by its label only,
 * no placeholder, never `editable={false}`; the options open on press. form.05: the native picker is not compared, so
 * the options are drawn as a sheet of the port's own (no rule of the pack for the list itself). The chevron
 * (`absolute right-3 top-1/2 h-4 w-4 text-ink-muted`) is drawn after the field, as in the source.
 */
export function Select({ label, value, options, onChange, error }: { label?: string; value: string; options: Option[]; onChange: (v: string) => void; error?: string }) {
  const c = useColors()
  const [open, setOpen] = useState(false)
  const selected = options.find((o) => o.value === value)
  return (
    <View style={{ gap: 6 }}>
      {label ? <FieldLabel>{label}</FieldLabel> : null}
      <View>
        <TextInput
          accessibilityLabel={label}
          value={selected?.label ?? ''}
          showSoftInputOnFocus={false}
          caretHidden
          contextMenuHidden
          onPressIn={() => setOpen(true)}
          style={[
            styles.field,
            font(400),
            { color: c.ink, backgroundColor: c.surface, borderColor: error ? c.danger : c.border, paddingLeft: 12, paddingRight: 36 },
          ]}
        />
        <View pointerEvents="none" style={{ position: 'absolute', right: 12, top: 0, bottom: 0, justifyContent: 'center' }}>
          <Icon icon={ChevronDown} size={16} color={c.inkMuted} />
        </View>
      </View>
      {error ? <FieldError message={error} /> : null}
      {open ? (
        <Portal>
          <View style={{ flex: 1, justifyContent: 'center', padding: 16 }}>
            <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: SCRIM }]} onPress={() => setOpen(false)} accessible={false} />
            <View style={{ maxHeight: '80%', borderRadius: R.xl, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, padding: 6, elevation: 8 }}>
              <ScrollView>
                {options.map((o) => (
                  <Pressable
                    key={o.value}
                    accessibilityRole="button"
                    accessibilityLabel={o.label}
                    accessibilityState={{ selected: o.value === value, disabled: !!o.disabled }}
                    disabled={o.disabled}
                    onPress={() => {
                      onChange(o.value)
                      setOpen(false)
                    }}
                    style={{ borderRadius: R.lg, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: o.value === value ? c.brandSoft : 'transparent' }}
                  >
                    <Text style={[TEXT.sm, font(o.value === value ? 500 : 400), { color: o.disabled ? alpha(c.inkMuted, 0.6) : o.value === value ? c.brand : c.inkSoft }]}>{o.label}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </View>
        </Portal>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  // h-9.5 = 38 with the 1 px border (box-sizing: border-box), rounded-lg, text-sm
  field: { height: 38, borderWidth: 1, borderRadius: R.lg, paddingHorizontal: 12, paddingVertical: 0, fontSize: 14, includeFontPadding: false },
})
