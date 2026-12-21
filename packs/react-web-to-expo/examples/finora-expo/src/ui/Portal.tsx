import { createContext, useCallback, useContext, useEffect, useId, useMemo, useState, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

/**
 * The original's dialogs are `createPortal(..., document.body)`: drawn over the whole app (header included) and listed
 * after the page in the tree. React Native has no portal; its `Modal` is a window of its own that hides the page from
 * the tree (routing.md, "What the compare showed"). This host is mounted once at the root, over the app area between the
 * safe-area insets (stack.09), and draws the registered overlays after the app, in the order they opened.
 */
interface PortalApi {
  mount: (key: string, node: ReactNode) => void
  unmount: (key: string) => void
}

const PortalContext = createContext<PortalApi | null>(null)

export function PortalHost({ children }: { children: ReactNode }) {
  const [nodes, setNodes] = useState<Array<[string, ReactNode]>>([])
  const mount = useCallback((key: string, node: ReactNode) => {
    setNodes((list) => {
      const i = list.findIndex(([k]) => k === key)
      if (i === -1) return [...list, [key, node]]
      const next = list.slice()
      next[i] = [key, node]
      return next
    })
  }, [])
  const unmount = useCallback((key: string) => setNodes((list) => list.filter(([k]) => k !== key)), [])
  const api = useMemo(() => ({ mount, unmount }), [mount, unmount])
  return (
    <PortalContext.Provider value={api}>
      {children}
      {nodes.map(([key, node]) => (
        <View key={key} style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {node}
        </View>
      ))}
    </PortalContext.Provider>
  )
}

/** Renders its children in the root host while mounted. */
export function Portal({ children }: { children: ReactNode }) {
  const api = useContext(PortalContext)
  const key = useId()
  useEffect(() => {
    api?.mount(key, children)
  })
  useEffect(() => () => api?.unmount(key), [api, key])
  return null
}
