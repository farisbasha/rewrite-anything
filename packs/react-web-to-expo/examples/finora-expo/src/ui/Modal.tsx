import { Fragment, type ReactNode } from 'react'
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useEffect } from 'react'
import { AlertTriangle, X } from 'lucide-react-native'
import { Portal } from './Portal'
import { Button, Icon, IconButton } from './basic'
import { R, SCRIM, TEXT, font, relaxed, useColors } from '../theme'

/**
 * Modal.tsx. At 384 dp the `sm:` classes do not apply (tw.09): the panel is a bottom sheet (`flex items-end
 * justify-center p-0`, `rounded-t-2xl`, `w-full`, `max-h-[92vh]`). Drawn as an overlay in the root host (Portal.tsx),
 * never as a React Native `Modal` (routing.md), so the page stays in the tree behind it. stack.09: the overlay fills the
 * app area and the sheet is pinned to its bottom with flex; 92vh is 92 % of that area. form.11: the body scrolls
 * (`flex-1 overflow-y-auto`) with `keyboardShouldPersistTaps`, the footer stays under it as on the web.
 * The scrim's `backdrop-blur-[2px]` has no tested mapping in this pack (SKILL.md): not drawn, written in PORT-LOG.md.
 * Escape closes the web dialog; Android's back button does here.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  size?: 'sm' | 'md' | 'lg'
  footer?: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose()
      return true
    })
    return () => sub.remove()
  }, [open, onClose])

  if (!open) return null
  return (
    <Portal>
      <ModalBody onClose={onClose} title={title} description={description} footer={footer}>
        {children}
      </ModalBody>
    </Portal>
  )
}

function ModalBody({ onClose, title, description, children, footer }: { onClose: () => void; title: string; description?: string; children: ReactNode; footer?: ReactNode }) {
  const c = useColors()
  return (
    <View style={styles.root} pointerEvents="box-none">
      {/* the scrim: aria-hidden, closes on press */}
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: SCRIM }]} onPress={onClose} aria-hidden importantForAccessibility="no" accessible={false} />
      <View
        accessibilityViewIsModal
        style={{
          maxHeight: '92%',
          width: '100%',
          borderTopLeftRadius: R['2xl'],
          borderTopRightRadius: R['2xl'],
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: c.surface,
          elevation: 8,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, borderBottomWidth: 1, borderBottomColor: c.border, paddingHorizontal: 20, paddingVertical: 16 }}>
          <View style={{ flexShrink: 1 }}>
            <Text accessibilityRole="header" style={[TEXT.base, font(600), { color: c.ink }]}>
              {title}
            </Text>
            {description ? <Text style={[TEXT.sm, font(400), { marginTop: 2, color: c.inkMuted }]}>{description}</Text> : null}
          </View>
          <IconButton icon={X} size={18} label="Close dialog" onPress={onClose} />
        </View>
        <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16 }} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
        {footer ? (
          <View style={{ flexDirection: 'column-reverse', gap: 8, borderTopWidth: 1, borderTopColor: c.border, paddingHorizontal: 20, paddingVertical: 16 }}>
            {footer}
          </View>
        ) : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
})

/** ConfirmDialog.tsx: a small modal with an alert icon, the message and Cancel / Confirm. */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = true,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const c = useColors()
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <Fragment>
          <Button variant="ghost" onPress={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onPress={onConfirm}>
            {confirmLabel}
          </Button>
        </Fragment>
      }
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ marginTop: 2, width: 36, height: 36, flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: R.full, backgroundColor: danger ? c.dangerSoft : c.infoSoft }}>
          <Icon icon={AlertTriangle} size={18} color={danger ? c.danger : c.info} />
        </View>
        <Text style={[TEXT.sm, font(400), relaxed(14), { flexShrink: 1, color: c.inkSoft }]}>{message}</Text>
      </View>
    </Modal>
  )
}
