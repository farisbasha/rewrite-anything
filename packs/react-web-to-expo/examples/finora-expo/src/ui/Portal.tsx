import { createContext, useCallback, useContext, useEffect, useId, useMemo, useState, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

/**
 * The original's dialogs are `createPortal(..., document.body)`: drawn over the whole app (header included) and listed
 * after the page in the tree. React Native has no portal; its `Modal` is a window of its own that hides the page from
 * the tree (routing.md, "What the compare showed"). This host is mounted once at the root, over the app area between the
 * safe-area insets (stack.09), and draws the registered overlays after the app, in the order they opened.
 */
interface PortalApi {
  mount: (key: string, node: ReactNode, z: number) => void
  unmount: (key: string) => void
}

const PortalContext = createContext<PortalApi | null>(null)

export function PortalHost({ children }: { children: ReactNode }) {
  const [nodes, setNodes] = useState<Array<[string, ReactNode, number]>>([])
  const mount = useCallback((key: string, node: ReactNode, z: number) => {
    setNodes((list) => {
      const i = list.findIndex(([k]) => k === key)
      if (i === -1) return [...list, [key, node, z]]
      const next = list.slice()
      next[i] = [key, node, z]
      return next
    })
  }, [])
  const unmount = useCallback((key: string) => setNodes((list) => list.filter(([k]) => k !== key)), [])
  const api = useMemo(() => ({ mount, unmount }), [mount, unmount])
  return (
    <PortalContext.Provider value={api}>
      {children}
      {nodes.map(([key, node, z]) => (
        <View key={key} style={[StyleSheet.absoluteFill, { zIndex: z }]} pointerEvents="box-none">
          {node}
        </View>
      ))}
    </PortalContext.Provider>
  )
}

/**
 * Renders its children in the root host while mounted, at the stacking level of the original's class: the header is
 * `sticky z-30` (Header.tsx), so a dialog (`z-50`, Modal.tsx), the search panel (`z-40`) and the month list (`z-30`, later in
 * the tree than the header) must carry their own z to be drawn over it (stack.09).
 */
export function Portal({ children, z = 50 }: { children: ReactNode; z?: number }) {
  const api = useContext(PortalContext)
  const key = useId()
  useEffect(() => {
    api?.mount(key, children, z)
  })
  useEffect(() => () => api?.unmount(key), [api, key])
  return null
}
