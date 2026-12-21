import { useCallback, useRef, useState, type ReactNode } from 'react'
import { Text, View } from 'react-native'
import { CheckCircle2, Info, X } from 'lucide-react-native'
import { ToastContext, type ToastTone } from '../context/ToastContext'
import { Icon, IconButton } from './basic'
import { R, TEXT, font, useColors } from '../theme'

interface Toast {
  id: string
  message: string
  tone: ToastTone
}

/**
 * Toast.tsx. The id is the same expression as the original's (determinism.10: the toast draws one Math.random number);
 * the toast is removed after 4500 ms, the delay of the source (determinism.09: never lengthened or removed). The stack
 * is `fixed bottom-4 left-1/2 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2`: 16 dp from the bottom and
 * both sides at 384 dp (stack.09: pinned with flex/absolute offsets inside the app area).
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const dismiss = useCallback((id: string) => {
    setToasts((list) => list.filter((t) => t.id !== id))
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
  }, [])

  const toast = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      setToasts((list) => [...list.slice(-2), { id, message, tone }])
      const timer = setTimeout(() => dismiss(id), 4500)
      timers.current.set(id, timer)
    },
    [dismiss],
  )

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <ToastStack toasts={toasts} dismiss={dismiss} />
    </ToastContext.Provider>
  )
}

function ToastStack({ toasts, dismiss }: { toasts: Toast[]; dismiss: (id: string) => void }) {
  const c = useColors()
  if (toasts.length === 0) return null
  const tones: Record<ToastTone, string> = { success: c.success, info: c.info, danger: c.danger }
  return (
    <View accessibilityLiveRegion="polite" pointerEvents="box-none" style={{ position: 'absolute', bottom: 16, left: 16, right: 16, gap: 8, zIndex: 60, elevation: 12 }}>
      {toasts.map((t) => (
        <View
          key={t.id}
          accessibilityRole="alert"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: R.xl, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, paddingHorizontal: 16, paddingVertical: 12, elevation: 6 }}
        >
          <Icon icon={t.tone === 'success' ? CheckCircle2 : Info} size={18} color={tones[t.tone]} />
          <Text style={[TEXT.sm, font(400), { flex: 1, color: c.ink }]}>{t.message}</Text>
          <IconButton icon={X} size={14} pad={4} label="Dismiss notification" onPress={() => dismiss(t.id)} />
        </View>
      ))}
    </View>
  )
}
