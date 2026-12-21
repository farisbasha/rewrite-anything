import type { ReactNode } from 'react'
import { ScrollView } from 'react-native'

/**
 * `<main className="mx-auto w-full max-w-6xl px-4 py-6">` around the route (sm: steps do not apply at 384 dp). The page
 * is taller than the screen, so it is the one vertical ScrollView of the screen (stack.08), the header stays outside it.
 * `gap` is the page's own `space-y-*` (24 for space-y-6), 0 for a plain block.
 */
export function Page({ children, gap = 0 }: { children: ReactNode; gap?: number }) {
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 24, gap }}>
      {children}
    </ScrollView>
  )
}
